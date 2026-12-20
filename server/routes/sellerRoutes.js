import express from "express";
import mongoose from "mongoose";
import Product from "../models/Product.js";
import Order from "../models/Order.js";
import { authenticate, requireRole } from "../middleware/auth.js";
import { cacheGet, cacheSet, cacheInvalidatePrefix } from "../modules/cache/redisCache.js";

const router = express.Router();

/**
 * GET /api/seller/products
 * Protected (Seller or Admin) - Returns seller's inventory and computed analytics with Redis cache
 */
router.get("/products", authenticate, requireRole("Seller", "Admin"), async (req, res, next) => {
  try {
    const sellerId = req.user._id;
    const cacheKey = `seller:dashboard:${sellerId.toString()}`;

    const cached = await cacheGet(cacheKey);
    if (cached) {
      res.setHeader("X-Cache", "HIT");
      return res.json({
        ...cached.value,
        cache: { status: "HIT", provider: cached.provider }
      });
    }

    const sellerProducts = await Product.find({ sellerId }).sort({ createdAt: -1 });
    const sellerOrders = await Order.find({ sellerIds: sellerId });

    const activeListings = sellerProducts.filter(
      (p) => p.status === "available" && p.quantity > 0
    ).length;

    const availableInventory = sellerProducts
      .filter((p) => p.status === "available")
      .reduce((sum, p) => sum + (p.quantity || 0), 0);

    let totalSoldUnits = 0;
    let totalRevenue = 0;

    sellerOrders.forEach((order) => {
      if (order.status === "Cancelled") return;
      order.items.forEach((item) => {
        if (item.sellerId && item.sellerId.toString() === sellerId.toString()) {
          totalSoldUnits += item.quantity;
          totalRevenue += item.price * item.quantity;
        }
      });
    });

    const payload = {
      success: true,
      data: {
        metrics: {
          activeListings,
          availableInventory,
          totalSoldUnits,
          totalRevenue: Math.round(totalRevenue * 100) / 100,
          totalListingsCount: sellerProducts.length
        },
        products: sellerProducts.map((p) => p.toJSON())
      }
    };

    await cacheSet(cacheKey, payload, 60);
    res.setHeader("X-Cache", "MISS");

    res.json({
      ...payload,
      cache: { status: "MISS" }
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/seller/orders
 * Protected (Seller or Admin) - Orders containing this seller's products
 */
router.get("/orders", authenticate, requireRole("Seller", "Admin"), async (req, res, next) => {
  try {
    const sellerId = req.user._id;

    const orders = await Order.find({ sellerIds: sellerId }).sort({ orderDate: -1 });

    const transformedOrders = orders.map((order) => {
      const sellerItems = order.items.filter(
        (item) => item.sellerId && item.sellerId.toString() === sellerId.toString()
      );
      const sellerSubtotal = sellerItems.reduce(
        (acc, item) => acc + item.price * item.quantity,
        0
      );

      return {
        id: order._id.toString(),
        orderNumber: order.orderNumber,
        orderDate: order.orderDate,
        status: order.status,
        buyerName: order.buyerDetails?.name || "Anonymous Buyer",
        buyerCity: order.buyerDetails?.city || "N/A",
        items: sellerItems,
        sellerSubtotal: Math.round(sellerSubtotal * 100) / 100
      };
    });

    res.json({
      success: true,
      count: transformedOrders.length,
      data: transformedOrders
    });
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/seller/orders/:id/status
 * Protected (Seller with items in the order, or Admin) - Advances order fulfillment status
 */
router.patch("/orders/:id/status", authenticate, requireRole("Seller", "Admin"), async (req, res, next) => {
  try {
    const allowedStatuses = ["Placed", "Processing", "Shipped", "Completed"];
    const { status } = req.body;

    if (!status || !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Order status must be one of: ${allowedStatuses.join(", ")}`
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }

    if (order.status === "Cancelled") {
      return res.status(400).json({
        success: false,
        message: "Cancelled orders cannot be moved back into fulfillment."
      });
    }

    const isParticipatingSeller = order.sellerIds.some(
      (sId) => sId.toString() === req.user._id.toString()
    );
    if (req.user.role !== "Admin" && !isParticipatingSeller) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized: You do not have items in this order."
      });
    }

    order.status = status;
    if (status === "Completed" && order.payment?.status === "Cash on Delivery") {
      order.payment.status = "Paid";
    }
    await order.save();
    await cacheInvalidatePrefix("seller:");

    res.json({
      success: true,
      message: `Order #${order.orderNumber} updated to ${status}.`,
      data: order.toJSON()
    });
  } catch (err) {
    next(err);
  }
});

export default router;
