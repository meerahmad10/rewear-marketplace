import express from "express";
import mongoose from "mongoose";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import { authenticate, requireRole } from "../middleware/auth.js";
import { cacheInvalidatePrefix } from "../modules/cache/redisCache.js";

const router = express.Router();

const PROMO_CODES = {
  REWEAR10: {
    code: "REWEAR10",
    type: "percent",
    value: 10,
    minSubtotal: 1000,
    description: "10% Sustainable Wardrobe Welcome Discount"
  },
  GREEN200: {
    code: "GREEN200",
    type: "fixed",
    value: 200,
    minSubtotal: 1500,
    description: "Rs. 200 Eco-Saver Discount"
  },
  FIRST15: {
    code: "FIRST15",
    type: "percent",
    value: 15,
    minSubtotal: 2500,
    description: "15% First Order Discount (on Rs. 2,500+)"
  }
};

function computePromoDiscount(rawCode, subtotal) {
  if (!rawCode || typeof rawCode !== "string" || !rawCode.trim()) {
    return { valid: false, discount: 0, promo: null };
  }
  const normalized = rawCode.trim().toUpperCase();
  const promo = PROMO_CODES[normalized];
  if (!promo) {
    return {
      valid: false,
      discount: 0,
      promo: null,
      error: `Promo code '${normalized}' is invalid or expired.`
    };
  }
  if (subtotal < promo.minSubtotal) {
    return {
      valid: false,
      discount: 0,
      promo,
      error: `Code '${normalized}' requires a minimum subtotal of Rs. ${promo.minSubtotal.toLocaleString()}.`
    };
  }

  const discount =
    promo.type === "percent"
      ? Math.round((subtotal * promo.value) / 100)
      : Math.min(promo.value, subtotal);

  return { valid: true, discount, promo };
}

/**
 * POST /api/orders/validate-promo
 * Validates a promo code against cart subtotal
 */
router.post("/validate-promo", authenticate, (req, res) => {
  const { code, subtotal } = req.body;
  const numSubtotal = Number(subtotal) || 0;
  const result = computePromoDiscount(code, numSubtotal);

  if (!result.valid) {
    return res.status(400).json({
      success: false,
      message: result.error || "Invalid promo code."
    });
  }

  return res.json({
    success: true,
    data: {
      code: result.promo.code,
      description: result.promo.description,
      discountAmount: result.discount
    }
  });
});

/**
 * POST /api/orders
 * Protected (Buyer only) - Authoritative checkout, payment & promo validation, inventory decrement
 */
router.post("/", authenticate, requireRole("Buyer"), async (req, res, next) => {
  try {
    const {
      buyerDetails,
      items,
      paymentMethod = "COD",
      paymentDetails = {},
      deliveryMethod = "standard",
      promoCode = ""
    } = req.body;

    // 1. Validate Buyer Details
    if (!buyerDetails || typeof buyerDetails !== "object") {
      return res.status(400).json({
        success: false,
        message: "Delivery details are required."
      });
    }

    const { name, phone, address, city, notes = "" } = buyerDetails;
    if (!name || typeof name !== "string" || !name.trim()) {
      return res.status(400).json({ success: false, message: "Full delivery name is required." });
    }
    if (!phone || typeof phone !== "string" || !phone.trim()) {
      return res.status(400).json({ success: false, message: "Contact phone number is required." });
    }
    if (!address || typeof address !== "string" || !address.trim()) {
      return res.status(400).json({ success: false, message: "Delivery address is required." });
    }
    if (!city || typeof city !== "string" || !city.trim()) {
      return res.status(400).json({ success: false, message: "Delivery city is required." });
    }

    // 2. Validate Payment Method Allowlist
    const allowedPayments = ["COD", "JazzCash", "EasyPaisa", "Card"];
    if (!allowedPayments.includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: `Payment method must be one of: ${allowedPayments.join(", ")}`
      });
    }

    if ((paymentMethod === "JazzCash" || paymentMethod === "EasyPaisa") && !paymentDetails?.walletPhone?.trim()) {
      return res.status(400).json({
        success: false,
        message: `Please enter your ${paymentMethod} mobile wallet number.`
      });
    }

    if (paymentMethod === "Card" && (!paymentDetails?.cardLast4 || String(paymentDetails.cardLast4).length !== 4)) {
      return res.status(400).json({
        success: false,
        message: "Valid card payment details are required."
      });
    }

    // 3. Validate Items Array
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Order must contain at least one item."
      });
    }

    const validatedItems = [];
    let subtotalAmount = 0;
    const productsToUpdate = [];

    for (const item of items) {
      const { productId, quantity } = item;
      const requestedQty = parseInt(quantity, 10);

      if (!productId || isNaN(requestedQty) || requestedQty <= 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid product ID or requested quantity in cart."
        });
      }

      if (!mongoose.Types.ObjectId.isValid(productId)) {
        return res.status(400).json({
          success: false,
          message: `Invalid product reference ID: '${productId}'.`
        });
      }

      const product = await Product.findById(productId);
      if (!product) {
        return res.status(400).json({
          success: false,
          message: `Product with ID '${productId}' was not found in our marketplace.`
        });
      }

      if (product.status !== "available" || product.quantity <= 0) {
        return res.status(400).json({
          success: false,
          message: `"${product.title}" is currently out of stock or already sold.`
        });
      }

      if (requestedQty > product.quantity) {
        return res.status(400).json({
          success: false,
          message: `Requested quantity for "${product.title}" (${requestedQty}) exceeds available stock (${product.quantity}).`
        });
      }

      const itemSubtotal = product.price * requestedQty;
      subtotalAmount += itemSubtotal;

      validatedItems.push({
        productId: product._id,
        title: product.title,
        price: product.price,
        quantity: requestedQty,
        imageUrl: product.imageUrl,
        category: product.category,
        size: product.size,
        condition: product.condition,
        sellerId: product.sellerId,
        sellerName: product.sellerName
      });

      productsToUpdate.push({
        product,
        newQuantity: product.quantity - requestedQty
      });
    }

    // 4. Shipping & Promo Discount Calculation
    const resolvedDelivery = deliveryMethod === "express" ? "express" : "standard";
    const shippingFee = resolvedDelivery === "express" ? 250 : 0;

    let discountAmount = 0;
    let appliedPromoCode = null;
    if (promoCode && typeof promoCode === "string" && promoCode.trim()) {
      const promoCheck = computePromoDiscount(promoCode, subtotalAmount);
      if (!promoCheck.valid) {
        return res.status(400).json({
          success: false,
          message: promoCheck.error || "Invalid promo code."
        });
      }
      discountAmount = promoCheck.discount;
      appliedPromoCode = promoCheck.promo.code;
    }

    const finalTotal = Math.max(
      0,
      Math.round((subtotalAmount + shippingFee - discountAmount) * 100) / 100
    );

    // 5. Deduct inventory in MongoDB
    for (const update of productsToUpdate) {
      update.product.quantity = update.newQuantity;
      if (update.newQuantity <= 0) {
        update.product.status = "sold";
        update.product.quantity = 0;
      }
      await update.product.save();
    }

    // 6. Create Order
    const sellerIds = [...new Set(validatedItems.map((item) => item.sellerId.toString()))];
    const orderNumber = `RW-${Math.floor(1000 + Math.random() * 9000)}`;

    const newOrder = new Order({
      orderNumber,
      buyerId: req.user._id,
      buyerDetails: {
        name: name.trim(),
        phone: phone.trim(),
        address: address.trim(),
        city: city.trim(),
        notes: typeof notes === "string" ? notes.trim().slice(0, 300) : ""
      },
      items: validatedItems,
      sellerIds,
      subtotalAmount,
      shippingFee,
      deliveryMethod: resolvedDelivery,
      discountAmount,
      promoCode: appliedPromoCode,
      payment: {
        method: paymentMethod,
        status: paymentMethod === "COD" ? "Cash on Delivery" : "Paid",
        walletPhone: paymentDetails?.walletPhone ? String(paymentDetails.walletPhone).trim() : null,
        cardLast4: paymentDetails?.cardLast4 ? String(paymentDetails.cardLast4).slice(-4) : null
      },
      totalAmount: finalTotal,
      status: "Placed"
    });

    await newOrder.save();

    await Promise.all([
      cacheInvalidatePrefix("products:"),
      cacheInvalidatePrefix("outfit:"),
      cacheInvalidatePrefix("seller:")
    ]);

    return res.status(201).json({
      success: true,
      message: "Order placed successfully! Thank you for choosing sustainable fashion.",
      data: newOrder.toJSON()
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/orders/my
 * Protected (Buyer only) - Buyer's personal order history
 */
router.get("/my", authenticate, requireRole("Buyer"), async (req, res, next) => {
  try {
    const userOrders = await Order.find({ buyerId: req.user._id }).sort({ orderDate: -1 });

    res.json({
      success: true,
      count: userOrders.length,
      data: userOrders.map((o) => o.toJSON())
    });
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/orders/:id/cancel
 * Protected (Buyer owner or Admin) - Cancels an unshipped order and restores product stock
 */
router.patch("/:id/cancel", authenticate, async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }

    const isOwner = order.buyerId.toString() === req.user._id.toString();
    const isAdmin = req.user.role === "Admin";

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized: You can only cancel your own orders."
      });
    }

    if (order.status !== "Placed") {
      return res.status(400).json({
        success: false,
        message: `Orders in '${order.status}' status can no longer be cancelled.`
      });
    }

    // Restore stock back to each product
    for (const item of order.items) {
      const product = await Product.findById(item.productId);
      if (product) {
        product.quantity += item.quantity;
        if (product.quantity > 0) {
          product.status = "available";
        }
        await product.save();
      }
    }

    order.status = "Cancelled";
    if (order.payment?.status === "Paid") {
      order.payment.status = "Refunded";
    }
    await order.save();

    await Promise.all([
      cacheInvalidatePrefix("products:"),
      cacheInvalidatePrefix("outfit:"),
      cacheInvalidatePrefix("seller:")
    ]);

    return res.json({
      success: true,
      message: "Order cancelled and item stock has been restored.",
      data: order.toJSON()
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/orders/:id
 * Protected (Buyer owner, participating Seller, or Admin)
 */
router.get("/:id", authenticate, async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({
        success: false,
        message: "Order not found."
      });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found."
      });
    }

    const isBuyer = order.buyerId.toString() === req.user._id.toString();
    const isSeller = order.sellerIds.some(
      (sId) => sId.toString() === req.user._id.toString()
    );
    const isAdmin = req.user.role === "Admin";

    if (!isBuyer && !isSeller && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized: You do not have permission to view this order."
      });
    }

    res.json({
      success: true,
      data: order.toJSON()
    });
  } catch (err) {
    next(err);
  }
});

export default router;
