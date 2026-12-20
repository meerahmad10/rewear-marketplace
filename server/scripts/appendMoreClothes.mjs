// Safe Append-Only Cloud Seeder
// Inserts new clothing listings (RW-141..RW-185) into live MongoDB Atlas WITHOUT deleting or modifying
// any existing users, orders, chats, or products, then refreshes Upstash Redis product caches.

import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, "../.env") });

import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import User from "../models/User.js";
import Product from "../models/Product.js";
import { extraClothesProducts } from "../data/extraClothesData.js";
import {
  initRedis,
  cacheInvalidatePrefix,
  closeCache
} from "../modules/cache/redisCache.js";

async function appendNewClothesSafely() {
  console.log("=================================================================");
  console.log("  SAFE APPEND-ONLY SEEDER -> LIVE MONGODB ATLAS + UPSTASH REDIS");
  console.log("=================================================================\n");

  try {
    await connectDB();
    await initRedis();

    const [mirSeller, fatimaSeller] = await Promise.all([
      User.findOne({ email: "mir@rewear.pk" }),
      User.findOne({ email: "fatima@rewear.pk" })
    ]);

    if (!mirSeller || !fatimaSeller) {
      throw new Error("Expected seller accounts (mir@rewear.pk / fatima@rewear.pk) not found in Atlas.");
    }

    const sellerMap = {
      "user-seller-mir": mirSeller,
      "user-seller-fatima": fatimaSeller
    };

    let insertedCount = 0;
    let skippedExisting = 0;

    for (let i = 0; i < extraClothesProducts.length; i++) {
      const item = extraClothesProducts[i];
      const existing = await Product.findOne({ productCode: item.productCode });
      if (existing) {
        skippedExisting += 1;
        continue;
      }

      const sellerDoc = sellerMap[item.sellerId] || mirSeller;
      const doc = new Product({
        productCode: item.productCode,
        title: item.title,
        description: item.description,
        category: item.category,
        gender: item.gender,
        size: item.size,
        condition: item.condition,
        price: item.price,
        quantity: item.quantity,
        imageUrl: item.imageUrl,
        sellerId: sellerDoc._id,
        sellerName: sellerDoc.name,
        status: "available"
      });

      await doc.save(); // Pre-save hook computes live 64-D CNN ONNX vectors!
      insertedCount += 1;
      if (insertedCount % 10 === 0 || insertedCount === extraClothesProducts.length) {
        console.log(`  -> Appended ${insertedCount} new garments so far...`);
      }
    }

    // Flush only product & outfit cache keys in Upstash Redis so live Vercel app updates immediately
    await Promise.all([
      cacheInvalidatePrefix("products:"),
      cacheInvalidatePrefix("outfit:"),
      cacheInvalidatePrefix("seller:")
    ]);

    const totalNow = await Product.countDocuments();
    const totalClothesNow = await Product.countDocuments({ category: { $ne: "Books" } });
    const totalBooksNow = await Product.countDocuments({ category: "Books" });

    console.log(`\n[SUCCESS] Added ${insertedCount} new garments (${skippedExisting} already existed).`);
    console.log(
      `[ATLAS CATALOG TOTAL]: ${totalNow} active listings (${totalClothesNow} Clothes & Accessories + ${totalBooksNow} Books).`
    );
    console.log(`[UPSTASH REDIS]: Cleared products:* and outfit:* cache keys — live on Vercel immediately!`);
  } finally {
    await closeCache();
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.close();
    }
  }
}

appendNewClothesSafely().catch((err) => {
  console.error("\n[APPEND SEEDER ERROR]:", err.message);
  process.exit(1);
});
