import "dotenv/config";
import app from "./app.js";
import { connectDB } from "./config/db.js";
import { seedDatabaseIfEmpty } from "./config/seedDB.js";
import { initRedis, closeCache, getCacheHealth } from "./modules/cache/redisCache.js";
import { getModelStatus } from "./modules/ai/outfitRecommender.js";

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    // 1. Connect to MongoDB (Atlas or Local)
    await connectDB();

    // 2. Initialize Redis Cache (or In-Memory TTL Fallback)
    await initRedis();

    // 3. Initialize Seed Data if database is empty
    await seedDatabaseIfEmpty();

    const cacheStatus = getCacheHealth();
    const aiStatus = getModelStatus();

    // 4. Start Express HTTP Server
    const server = app.listen(PORT, () => {
      console.log(`=======================================================`);
      console.log(`  ReWear Modular Monolith API running on port ${PORT}`);
      console.log(`  Cache:     ${cacheStatus.provider} (Redis connected: ${cacheStatus.redisConnected})`);
      console.log(`  AI Engine: ${aiStatus.mode}`);
      console.log(`  Health:    http://localhost:${PORT}/api/health`);
      console.log(`  Demo Accounts (Password: demo123):`);
      console.log(`    Admin:   admin@rewear.pk`);
      console.log(`    Seller:  mir@rewear.pk`);
      console.log(`    Buyer:   hamza@rewear.pk`);
      console.log(`=======================================================`);
    });

    const shutdown = async () => {
      console.log("\n[Server] Gracefully shutting down...");
      await closeCache();
      server.close(() => {
        console.log("[Server] HTTP server closed.");
        process.exit(0);
      });
    };

    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
  } catch (err) {
    console.error("[Server Error] Failed to start server:", err);
    process.exit(1);
  }
}

startServer();
