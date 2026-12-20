import User from "../models/User.js";
import Product from "../models/Product.js";
import Order from "../models/Order.js";
import { initialUsers, initialProducts } from "../data/seedData.js";
import { cacheFlushAll, cacheInvalidatePrefix } from "../modules/cache/redisCache.js";

export async function seedDatabaseIfEmpty(forceReset = false) {
  try {
    const [userCount, productCount, mirUserExisting, fatimaUserExisting] = await Promise.all([
      User.countDocuments(),
      Product.countDocuments(),
      User.findOne({ email: "mir@rewear.pk" }),
      User.findOne({ email: "fatima@rewear.pk" })
    ]);

    // If base users & products already exist and forceReset is false, safely append any new catalog codes!
    if (!forceReset && userCount >= 4 && productCount >= 16 && mirUserExisting) {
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

      // Check which productCodes from initialProducts (RW-101..RW-185) are missing and append them safely
      const existingCodesDocs = await Product.find({}, { productCode: 1 }).lean();
      const existingCodes = new Set(
        existingCodesDocs.map((d) => d.productCode).filter(Boolean)
      );

      const sellerLookup = {
        "user-seller-mir": mirUserExisting,
        "user-seller-fatima": fatimaUserExisting || mirUserExisting
      };

      let appended = 0;
      for (let i = 0; i < initialProducts.length; i++) {
        const p = initialProducts[i];
        const code = p.productCode || `RW-${101 + i}`;
        if (existingCodes.has(code)) continue;

        const sellerDoc = sellerLookup[p.sellerId] || mirUserExisting;
        const newProd = new Product({
          productCode: code,
          title: p.title,
          description: p.description,
          category: p.category,
          gender: p.gender,
          size: p.size,
          condition: p.condition,
          price: p.price,
          quantity: p.quantity,
          imageUrl: p.imageUrl,
          sellerId: sellerDoc._id,
          sellerName: sellerDoc.name,
          status: p.status || "available",
          createdAt: new Date(Date.now() - (initialProducts.length - i) * 60 * 1000)
        });
        await newProd.save();
        appended += 1;
      }

      if (appended > 0) {
        await Promise.all([
          cacheInvalidatePrefix("products:"),
          cacheInvalidatePrefix("outfit:"),
          cacheInvalidatePrefix("seller:")
        ]);
        console.log(`[Database] Auto-appended ${appended} new catalog items (total now: ${productCount + appended}).`);
      } else {
        console.log(`[Database] Catalog up to date (${userCount} users, ${productCount} listings).`);
      }
      return;
    }

    console.log(
      `[Database] Seeding full ${initialProducts.length}-item catalog with gender tags & visual vectors...`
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

    // 2. Seed All Products (RW-101..RW-185)
    const createdProductsMap = new Map();
    for (let i = 0; i < initialProducts.length; i++) {
      const p = initialProducts[i];
      const sellerUser = createdUsersMap.get(p.sellerId);
      if (!sellerUser) continue;

      const productDoc = new Product({
        productCode: p.productCode || `RW-${101 + i}`,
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
        createdAt: p.createdAt || new Date(Date.now() - (initialProducts.length - i) * 3600 * 1000)
      });
      await productDoc.save();
      createdProductsMap.set(p.id, productDoc);
    }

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
    console.log(`[Database] Full seeding complete (${createdProductsMap.size} listings).`);
  } catch (error) {
    console.error("[Database Error] Seeding failed:", error);
    throw error;
  }
}

export default seedDatabaseIfEmpty;
