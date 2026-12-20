import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";

import authRoutes from "./routes/authRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import sellerRoutes from "./routes/sellerRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import uploadRoutes from "./routes/uploadRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import stylistRoutes from "./routes/stylistRoutes.js";
import { notFoundHandler, errorHandler } from "./middleware/errorHandler.js";
import { noSqlSanitize, xssSanitize } from "./middleware/security.js";
import { getCacheHealth } from "./modules/cache/redisCache.js";
import { getModelStatus } from "./modules/ai/outfitRecommender.js";
import { getMediaHealth } from "./modules/media/cloudinaryService.js";

const app = express();

// Enable reverse proxy trust for Render / Vercel HTTPS cookies
app.set("trust proxy", 1);

// 1. Security Headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }
  })
);

// 2. Cross-Origin Resource Sharing (CORS) Configuration
const envOrigins = (process.env.CLIENT_ORIGIN || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

const CORS_ALLOWLIST = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:5000",
  "http://127.0.0.1:5000",
  ...envOrigins
];

app.use(
  cors({
    origin(origin, callback) {
      const allowVercelPreview =
        process.env.ALLOW_VERCEL_PREVIEWS !== "false" &&
        origin &&
        origin.endsWith(".vercel.app");

      if (!origin || CORS_ALLOWLIST.includes(origin) || allowVercelPreview) {
        callback(null, true);
      } else {
        console.warn(`[CORS Blocked] Origin not in allowlist: ${origin}`);
        callback(new Error("Not allowed by CORS policy."));
      }
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
    exposedHeaders: ["X-Cache"]
  })
);

// 3. Body Parsing with bounded size limits
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

// 4. Cookie Parser
app.use(cookieParser());

// 5. NoSQL Injection Sanitization
app.use(noSqlSanitize);

// 6. Cross-Site Scripting (XSS) Sanitization
app.use(xssSanitize);

// 7. Health Check API (Reports DB, Security, Redis Cache, and AI Recommender status)
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    architecture: "modular-monolith",
    service: "ReWear Marketplace API",
    database: "MongoDB (rewear)",
    cache: getCacheHealth(),
    mediaStorage: getMediaHealth(),
    aiOutfitRecommender: getModelStatus(),
    security: {
      noSqlDefense: "active",
      xssSanitization: "active",
      httpOnlyCookies: "active",
      corsAllowlist: "active",
      helmetHeaders: "active"
    },
    version: "3.0.0",
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

// 8. Mount Application Modules & Routes
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/seller", sellerRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/chats", chatRoutes);
app.use("/api/stylist", stylistRoutes);

// 9. Error Handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
