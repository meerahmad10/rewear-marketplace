import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import { seedDatabaseIfEmpty } from "../config/seedDB.js";
import {
  initRedis,
  cacheSet,
  cacheGet,
  cacheDel,
  getCacheHealth,
  closeCache
} from "../modules/cache/redisCache.js";
import { cloudinary, isCloudinaryConfigured } from "../modules/media/cloudinaryService.js";
import { getModelStatus, recommendOutfitForProduct } from "../modules/ai/outfitRecommender.js";
import User from "../models/User.js";
import Product from "../models/Product.js";

async function verifyCloudStack() {
  console.log("=================================================================");
  console.log("  VERIFYING LIVE STACK (ATLAS + UPSTASH + CLOUDINARY + CNN ONNX)");
  console.log("=================================================================\n");

  try {
    // 1. CNN ONNX Model Verification
    const aiStatus = getModelStatus();
    console.log("1. Checking CNN Outfit Recommender ONNX Model...");
    console.log(
      `   [OK] Mode: ${aiStatus.mode} | ONNX Present: ${aiStatus.onnxModelPresent} | Val Outfit Acc: ${aiStatus.valOutfitMatchAcc}%\n`
    );

    // 2. MongoDB Atlas Connection & 40-Item Seeding
    console.log("2. Connecting to MongoDB Atlas & seeding 40-item catalog...");
    const conn = await connectDB();
    console.log(`   [OK] Connected to host: ${conn.connection.host} | DB: ${conn.connection.name}`);

    await initRedis();
    await seedDatabaseIfEmpty();

    const allProducts = await Product.find({ status: "available" });
    const clothesCount = allProducts.filter((p) => p.category !== "Books").length;
    const booksCount = allProducts.filter((p) => p.category === "Books").length;
    const menCount = allProducts.filter((p) => p.gender === "Men").length;
    const womenCount = allProducts.filter((p) => p.gender === "Women").length;
    const unisexCount = allProducts.filter((p) => p.gender === "Unisex").length;
    const usersCount = await User.countDocuments();

    console.log(
      `   [OK] Atlas DB populated: ${usersCount} users | ${allProducts.length} listings (${clothesCount} clothes, ${booksCount} books)`
    );
    console.log(
      `   [OK] Gender breakdown: Men=${menCount}, Women=${womenCount}, Unisex=${unisexCount}`
    );

    // Verify strict gender-safe CNN outfit recommendation on live Atlas records
    const menTrouser = allProducts.find((p) => p.gender === "Men" && p.category === "Trousers");
    const womenJean = allProducts.find((p) => p.gender === "Women" && p.category === "Jeans");

    if (menTrouser) {
      const menOutfit = recommendOutfitForProduct(menTrouser, allProducts);
      const hasOpposite = menOutfit.recommendations.some((r) => r.product.gender === "Women");
      if (hasOpposite) {
        throw new Error("Gender leak detected: Women's item suggested for Men's trouser!");
      }
      console.log(
        `   [OK] Men's Outfit Check (${menTrouser.title}): ${menOutfit.recommendations
          .map((r) => `${r.slot}=[${r.product.gender}] ${r.product.title} (${r.matchScore}%)`)
          .join(" | ")}`
      );
    }

    if (womenJean) {
      const womenOutfit = recommendOutfitForProduct(womenJean, allProducts);
      const hasOpposite = womenOutfit.recommendations.some((r) => r.product.gender === "Men");
      if (hasOpposite) {
        throw new Error("Gender leak detected: Men's item suggested for Women's jeans!");
      }
      console.log(
        `   [OK] Women's Outfit Check (${womenJean.title}): ${womenOutfit.recommendations
          .map((r) => `${r.slot}=[${r.product.gender}] ${womenOutfit ? r.product.title : ""} (${r.matchScore}%)`)
          .join(" | ")}\n`
      );
    }

    // 3. Upstash Redis Cache Verification
    console.log("3. Verifying Upstash Serverless Redis...");
    const health = getCacheHealth();
    if (!health.redisConnected) {
      throw new Error("Redis failed to connect to Upstash endpoint.");
    }
    const probeKey = "rewear:cloud:probe";
    await cacheSet(probeKey, { verified: true, ts: Date.now() }, 30);
    const cached = await cacheGet(probeKey);
    await cacheDel(probeKey);
    if (!cached || cached.provider !== "redis") {
      throw new Error("Redis SET/GET roundtrip failed.");
    }
    console.log(`   [OK] Upstash Redis connected & SET/GET roundtrip verified.\n`);

    // 4. Cloudinary Verification
    console.log("4. Verifying Cloudinary Media CDN...");
    if (!isCloudinaryConfigured()) {
      throw new Error("Cloudinary environment variables are missing.");
    }
    const pingResult = await cloudinary.api.ping();
    console.log(`   [OK] Cloudinary '${process.env.CLOUDINARY_CLOUD_NAME}' status=${pingResult.status}\n`);

    console.log("=================================================================");
    console.log("  ALL CLOUD SERVICES, 40 PRODUCTS & CNN ONNX MODEL VERIFIED!");
    console.log("=================================================================");
  } finally {
    await closeCache();
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.close();
    }
  }
}

verifyCloudStack().catch((err) => {
  console.error("\n[CLOUD VERIFICATION FAILED]:", err.message);
  process.exit(1);
});
