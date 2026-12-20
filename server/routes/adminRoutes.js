import express from "express";
import User from "../models/User.js";
import Product from "../models/Product.js";
import Order from "../models/Order.js";
import { authenticate, requireRole } from "../middleware/auth.js";

const router = express.Router();

/**
 * GET /api/admin/overview
 * Protected (Admin only) - Platform analytics, all listings, and recent orders
 */
router.get("/overview", authenticate, requireRole("Admin"), async (_req, res, next) => {
  try {
    const [users, products, orders] = await Promise.all([
      User.find({}).sort({ createdAt: -1 }),
      Product.find({}).sort({ createdAt: -1 }),
      Order.find({}).sort({ orderDate: -1 }).limit(30)
    ]);

    const buyersCount = users.filter((u) => u.role === "Buyer").length;
    const sellersCount = users.filter((u) => u.role === "Seller").length;
    const activeProducts = products.filter((p) => p.status === "available" && p.quantity > 0).length;
    const booksCount = products.filter((p) => p.category === "Books").length;

    const validOrders = orders.filter((o) => o.status !== "Cancelled");
    const grossMerchandiseValue = validOrders.reduce(
      (sum, o) => sum + (Number(o.totalAmount) || 0),
      0
    );

    res.json({
      success: true,
      data: {
        metrics: {
          totalUsers: users.length,
          buyersCount,
          sellersCount,
          totalProducts: products.length,
          activeProducts,
          booksCount,
          totalOrders: orders.length,
          grossMerchandiseValue: Math.round(grossMerchandiseValue * 100) / 100
        },
        products: products.map((p) => p.toJSON()),
        orders: orders.map((o) => o.toJSON()),
        users: users.map((u) => u.toJSON())
      }
    });
  } catch (err) {
    next(err);
  }
});

export default router;
