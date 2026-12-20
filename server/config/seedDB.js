import User from "../models/User.js";
import Product from "../models/Product.js";
import Order from "../models/Order.js";
import { initialUsers, initialProducts } from "../data/seedData.js";
import { cacheFlushAll } from "../modules/cache/redisCache.js";

export async function seedDatabaseIfEmpty(forceReset = false) {
  try {
    const [userCount, productCount, mirExists] = await Promise.all([
      User.countDocuments(),
      Product.countDocuments(),
      User.findOne({ email: "mir@rewear.pk" })
    ]);

    // Preserve records once the expanded 35+ item catalog (34 clothes + 6 books) is already seeded
    if (!forceReset && userCount >= 4 && productCount >= 35 && mirExists) {
      const adminExists = await User.findOne({ email: "admin@rewear.pk" });
      if (!adminExists) {
        const adminDoc = new User({
          name: "ReWear Admin",
          email: "admin@rewear.pk",
          password: "demo123",
          role: "Admin"
        });
        await adminDoc.save();
      }
      console.log(
        `[Database] Catalog ready (${userCount} users, ${productCount} listings including clothing & books).`
      );
      return;
    }

    console.log(
      `[Database] Seeding expanded 40-item catalog (34 gender-tagged clothes + 6 books) with live CNN ONNX embeddings...`
    );

    await Promise.all([
      User.deleteMany({}),
      Product.deleteMany({}),
      Order.deleteMany({})
    ]);

    // 1. Seed Users
    const createdUsersMap = new Map();
    for (const u of initialUsers) {
      const userDoc = new User({
        name: u.name,
        email: u.email,
        password: u.password,
        role: u.role,
        createdAt: u.createdAt || new Date()
      });
      await userDoc.save();
      createdUsersMap.set(u.id, userDoc);
    }
    console.log(`  -> Seeded ${createdUsersMap.size} accounts (Admin, Sellers, Buyers).`);

    // 2. Seed 40 Products (34 Clothes + 6 Books) — pre-save hook computes CNN ONNX embeddings!
    const createdProductsMap = new Map();
    let idx = 0;

    for (const p of initialProducts) {
      idx += 1;
      const sellerUser = createdUsersMap.get(p.sellerId);
      if (!sellerUser) continue;

      const productDoc = new Product({
        productCode: p.productCode || `RW-${100 + idx}`,
        title: p.title,
        description: p.description,
        category: p.category,
        gender: p.gender,
        size: p.size,
        condition: p.condition,
        price: p.price,
        quantity: p.quantity,
        imageUrl: p.imageUrl,
        sellerId: sellerUser._id,
        sellerName: sellerUser.name,
        status: p.status || "available",
        createdAt: p.createdAt || new Date(Date.now() - (40 - idx) * 3600 * 1000)
      });
      await productDoc.save();
      createdProductsMap.set(p.id, productDoc);
    }
    console.log(
      `  -> Seeded ${createdProductsMap.size} listings (34 Men/Women/Unisex clothes + 6 Books) with CNN embeddings.`
    );

    // 3. Seed Sample Order
    const buyerUser = createdUsersMap.get("user-buyer-1");
    const mirUser = createdUsersMap.get("user-seller-mir");
    const seededProd2 = createdProductsMap.get("prod-2");

    if (buyerUser && mirUser && seededProd2) {
      const orderDoc = new Order({
        orderNumber: "RW-1001",
        buyerId: buyerUser._id,
        buyerDetails: {
          name: buyerUser.name,
          phone: "+92 300 1234567",
          address: "House 42, Street 8, F-7/2",
          city: "Islamabad"
        },
        items: [
          {
            productId: seededProd2._id,
            title: seededProd2.title,
            price: seededProd2.price,
            quantity: 1,
            imageUrl: seededProd2.imageUrl,
            category: seededProd2.category,
            size: seededProd2.size,
            condition: seededProd2.condition,
            sellerId: mirUser._id,
            sellerName: mirUser.name
          }
        ],
        sellerIds: [mirUser._id],
        totalAmount: seededProd2.price,
        status: "Completed",
        orderDate: new Date("2026-10-09T17:30:00.000Z")
      });
      await orderDoc.save();
    }

    await cacheFlushAll();
    console.log("[Database] Expanded seeding & Redis cache refresh complete.");
  } catch (error) {
    console.error("[Database Error] Seeding failed:", error);
    throw error;
  }
}

export default seedDatabaseIfEmpty;
