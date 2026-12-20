// Vercel Serverless Entry Point for ReWear Modular Monolith Express API
import app from "../server/app.js";
import { connectDB } from "../server/config/db.js";
import { seedDatabaseIfEmpty } from "../server/config/seedDB.js";
import { initRedis } from "../server/modules/cache/redisCache.js";

let initializationPromise = null;

export default async function handler(req, res) {
  if (!initializationPromise) {
    initializationPromise = (async () => {
      await connectDB();
      await initRedis();
      await seedDatabaseIfEmpty();
    })().catch((err) => {
      initializationPromise = null;
      throw err;
    });
  }

  await initializationPromise;
  return app(req, res);
}
