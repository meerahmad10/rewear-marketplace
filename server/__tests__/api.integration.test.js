import mongoose from "mongoose";
import request from "supertest";
import app from "../app.js";
import User from "../models/User.js";
import Product from "../models/Product.js";
import Order from "../models/Order.js";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import { generateToken } from "../middleware/auth.js";
import { cacheFlushAll, closeCache } from "../modules/cache/redisCache.js";

const TEST_DB_URI =
  process.env.TEST_MONGODB_URI || "mongodb://127.0.0.1:27017/rewear_jest_test";

describe("ReWear Modular Monolith API — Jest & Supertest Suite", () => {
  let adminUser;
  let sellerMir;
  let sellerFatima;
  let buyerHamza;

  let adminToken;
  let sellerMirToken;
  let sellerFatimaToken;
  let buyerToken;

  let trousersProduct;
  let shirtProduct;
  let jacketProduct;
  let shoesProduct;

  beforeAll(async () => {
    mongoose.set("strictQuery", true);
    await mongoose.connect(TEST_DB_URI);
  });

  beforeEach(async () => {
    await cacheFlushAll();
    await Promise.all([
      User.deleteMany({}),
      Product.deleteMany({}),
      Order.deleteMany({}),
      Conversation.deleteMany({}),
      Message.deleteMany({})
    ]);

    adminUser = await User.create({
      name: "System Admin",
      email: "admin.test@rewear.pk",
      password: "password123",
      role: "Admin"
    });

    sellerMir = await User.create({
      name: "Mir Seller",
      email: "mir.test@rewear.pk",
      password: "password123",
      role: "Seller"
    });

    sellerFatima = await User.create({
      name: "Fatima Seller",
      email: "fatima.test@rewear.pk",
      password: "password123",
      role: "Seller"
    });

    buyerHamza = await User.create({
      name: "Hamza Buyer",
      email: "hamza.test@rewear.pk",
      password: "password123",
      role: "Buyer"
    });

    adminToken = generateToken(adminUser);
    sellerMirToken = generateToken(sellerMir);
    sellerFatimaToken = generateToken(sellerFatima);
    buyerToken = generateToken(buyerHamza);

    trousersProduct = await Product.create({
      productCode: "RW-501",
      title: "Men's Pleated Charcoal Wool Trousers",
      description: "Tailored charcoal grey men's trousers with double pleats and clean drape.",
      category: "Trousers",
      gender: "Men",
      size: "32",
      condition: "Like New",
      price: 3200,
      quantity: 3,
      imageUrl: "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?w=800",
      sellerId: sellerMir._id,
      sellerName: sellerMir.name
    });

    shirtProduct = await Product.create({
      productCode: "RW-502",
      title: "Men's Minimalist Bone White Cotton Shirt",
      description: "Crisp organic cotton button-down shirt in warm neutral white.",
      category: "Shirts",
      gender: "Men",
      size: "M",
      condition: "Like New",
      price: 2400,
      quantity: 2,
      imageUrl: "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=800",
      sellerId: sellerFatima._id,
      sellerName: sellerFatima.name
    });

    jacketProduct = await Product.create({
      productCode: "RW-503",
      title: "Men's Structured Navy Wool Blazer Jacket",
      description: "Single-breasted navy wool jacket with clean minimalist lapel.",
      category: "Jackets",
      gender: "Men",
      size: "L",
      condition: "Good",
      price: 5800,
      quantity: 1,
      imageUrl: "https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=800",
      sellerId: sellerMir._id,
      sellerName: sellerMir.name
    });

    shoesProduct = await Product.create({
      productCode: "RW-504",
      title: "Retro White Leather Court Sneakers",
      description: "Clean white leather low-top sneakers with grey suede trim.",
      category: "Shoes",
      gender: "Unisex",
      size: "42",
      condition: "Good",
      price: 3500,
      quantity: 2,
      imageUrl: "https://images.unsplash.com/photo-1560769629-975ec94e6a86?w=800",
      sellerId: sellerMir._id,
      sellerName: sellerMir.name
    });
  });

  afterAll(async () => {
    await cacheFlushAll();
    await closeCache();
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.dropDatabase();
      await mongoose.connection.close();
    }
  });

  // =========================================================================
  // 1. PATCH /api/products/:code — Comprehensive 4+ Case Validation & RBAC
  // =========================================================================
  describe("PATCH /api/products/:code", () => {
    test("1. Valid Partial Update (200 OK): Authorized Admin updates product fields and persists in DB", async () => {
      const res = await request(app)
        .patch(`/api/products/${trousersProduct.productCode}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          title: "Tailored Charcoal Merino Trousers",
          price: 3450,
          quantity: 5
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.title).toBe("Tailored Charcoal Merino Trousers");
      expect(res.body.data.price).toBe(3450);
      expect(res.body.data.quantity).toBe(5);

      // Verify persistence directly in MongoDB
      const updatedInDb = await Product.findById(trousersProduct._id);
      expect(updatedInDb.title).toBe("Tailored Charcoal Merino Trousers");
      expect(updatedInDb.price).toBe(3450);
      expect(updatedInDb.quantity).toBe(5);
    });

    test("2. Attempt to Change Immutable Product Code (422 Unprocessable Entity & READ_ONLY_FIELD)", async () => {
      const res = await request(app)
        .patch(`/api/products/${trousersProduct.productCode}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          productCode: "RW-999",
          price: 3000
        });

      expect(res.status).toBe(422);
      expect(res.body.success).toBe(false);
      expect(res.body.code).toBe("READ_ONLY_FIELD");

      // Verify productCode was not altered in DB
      const unchangedInDb = await Product.findById(trousersProduct._id);
      expect(unchangedInDb.productCode).toBe("RW-501");
    });

    test("3. Unknown Product Code (404 Not Found): Returns 404 with clear error message", async () => {
      const res = await request(app)
        .patch("/api/products/RW-UNKNOWN-404")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          price: 2500
        });

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/not found/i);
    });

    test("4. Unauthorized Buyer Access (403 Forbidden): Rejects Buyer token and leaves DB untouched", async () => {
      const res = await request(app)
        .patch(`/api/products/${trousersProduct.productCode}`)
        .set("Authorization", `Bearer ${buyerToken}`)
        .send({
          price: 500
        });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);

      // Confirm DB price was NOT modified
      const inDb = await Product.findById(trousersProduct._id);
      expect(inDb.price).toBe(3200);
    });

    test("5. Non-Owner Seller Access (403 Forbidden): Seller cannot PATCH another Seller's listing", async () => {
      const res = await request(app)
        .patch(`/api/products/${trousersProduct._id}`)
        .set("Authorization", `Bearer ${sellerFatimaToken}`)
        .send({
          price: 999
        });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });
  });

  // =========================================================================
  // 2. POST /api/orders & Inventory Coherence
  // =========================================================================
  describe("POST /api/orders & RBAC", () => {
    test("Authorizes Buyer checkout, calculates server total, and decrements product stock", async () => {
      const res = await request(app)
        .post("/api/orders")
        .set("Authorization", `Bearer ${buyerToken}`)
        .send({
          buyerDetails: {
            name: "Hamza Buyer",
            phone: "+92 300 1234567",
            address: "Street 10, F-8",
            city: "Islamabad"
          },
          items: [
            { productId: trousersProduct._id.toString(), quantity: 2 }
          ]
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.totalAmount).toBe(6400);

      const updatedTrousers = await Product.findById(trousersProduct._id);
      expect(updatedTrousers.quantity).toBe(1);
    });

    test("Rejects Seller attempting to place a Buyer order with 403 Forbidden", async () => {
      const res = await request(app)
        .post("/api/orders")
        .set("Authorization", `Bearer ${sellerMirToken}`)
        .send({
          buyerDetails: {
            name: "Mir Seller",
            phone: "+92 300 0000000",
            address: "DHA Phase 5",
            city: "Lahore"
          },
          items: [{ productId: shirtProduct._id.toString(), quantity: 1 }]
        });

      expect(res.status).toBe(403);
    });

    test("Applies promo code REWEAR10, allows Seller fulfillment update, and restores stock on Buyer cancel", async () => {
      // 1. Place order with REWEAR10 (10% off 3200 = 2880)
      const createRes = await request(app)
        .post("/api/orders")
        .set("Authorization", `Bearer ${buyerToken}`)
        .send({
          buyerDetails: {
            name: "Hamza Buyer",
            phone: "+92 300 1234567",
            address: "F-7/2",
            city: "Islamabad"
          },
          paymentMethod: "JazzCash",
          paymentDetails: { walletPhone: "03001234567" },
          promoCode: "REWEAR10",
          items: [{ productId: trousersProduct._id.toString(), quantity: 1 }]
        });

      expect(createRes.status).toBe(201);
      expect(createRes.body.data.discountAmount).toBe(320);
      expect(createRes.body.data.totalAmount).toBe(2880);
      expect(createRes.body.data.payment.method).toBe("JazzCash");

      // 2. Buyer cancels while still "Placed" -> restores stock back to 3
      const cancelRes = await request(app)
        .patch(`/api/orders/${createRes.body.data.id}/cancel`)
        .set("Authorization", `Bearer ${buyerToken}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.data.status).toBe("Cancelled");

      const restoredProduct = await Product.findById(trousersProduct._id);
      expect(restoredProduct.quantity).toBe(3);

      // 3. Admin overview endpoint enforces Admin RBAC
      const adminOverview = await request(app)
        .get("/api/admin/overview")
        .set("Authorization", `Bearer ${adminToken}`);
      expect(adminOverview.status).toBe(200);
      expect(adminOverview.body.data.metrics.totalUsers).toBeGreaterThanOrEqual(4);

      const buyerAdminAttempt = await request(app)
        .get("/api/admin/overview")
        .set("Authorization", `Bearer ${buyerToken}`);
      expect(buyerAdminAttempt.status).toBe(403);
    });
  });

  // =========================================================================
  // 3. Redis / Fallback Caching & AI "Complete the Outfit" Module
  // =========================================================================
  describe("Cache Layer & AI Complete-the-Outfit Recommender", () => {
    test("GET /api/products sets X-Cache MISS then HIT, and invalidates after PATCH", async () => {
      const first = await request(app).get("/api/products");
      expect(first.status).toBe(200);
      expect(first.headers["x-cache"]).toBe("MISS");

      const second = await request(app).get("/api/products");
      expect(second.status).toBe(200);
      expect(second.headers["x-cache"]).toBe("HIT");

      // Mutate product via PATCH -> must invalidate cache
      await request(app)
        .patch(`/api/products/${trousersProduct.productCode}`)
        .set("Authorization", `Bearer ${sellerMirToken}`)
        .send({ price: 3300 });

      const afterMutation = await request(app).get("/api/products");
      expect(afterMutation.headers["x-cache"]).toBe("MISS");
    });

    test("GET /api/products/:id/complete-outfit uses CNN ONNX model and strictly blocks opposite-gender & Book items", async () => {
      // Seed opposite-gender Women's items + a Book to verify they are NEVER suggested for Men's Trousers
      const womensBlouse = await Product.create({
        productCode: "RW-505",
        title: "Women's Champagne Silk Blouse",
        description: "Fluid women's silk blouse with delicate drape and sheen.",
        category: "Shirts",
        gender: "Women",
        size: "S",
        condition: "New with Tags",
        price: 3600,
        quantity: 2,
        imageUrl: "https://images.unsplash.com/photo-1564257631407-4deb1f99d992?w=800",
        sellerId: sellerFatima._id,
        sellerName: sellerFatima.name
      });

      const womensJeans = await Product.create({
        productCode: "RW-506",
        title: "Women's High-Waist Ecru Wide-Leg Jeans",
        description: "High-waisted ecru cream denim jeans tailored for women.",
        category: "Jeans",
        gender: "Women",
        size: "28",
        condition: "Like New",
        price: 3200,
        quantity: 2,
        imageUrl: "https://images.unsplash.com/photo-1584370848010-d7fe6bc767ec?w=800",
        sellerId: sellerFatima._id,
        sellerName: sellerFatima.name
      });

      const bookItem = await Product.create({
        productCode: "RW-507",
        title: "The Curated Closet Book",
        description: "Hardcover guide to minimalist sustainable capsule wardrobes.",
        category: "Books",
        gender: "Unisex",
        size: "Hardcover",
        condition: "Like New",
        price: 1500,
        quantity: 3,
        imageUrl: "https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=800",
        sellerId: sellerFatima._id,
        sellerName: sellerFatima.name
      });

      // 1. Men's Trousers -> must ONLY suggest Men or Unisex clothing (never Women's blouse, never Books)
      const menRes = await request(app).get(
        `/api/products/${trousersProduct._id}/complete-outfit`
      );

      expect(menRes.status).toBe(200);
      expect(menRes.body.success).toBe(true);
      expect(menRes.body.data.modelInfo.onnxModelPresent).toBe(true);
      expect(menRes.body.data.modelInfo.mode).toBe("cnn-onnx");
      expect(menRes.body.data.anchorProduct.gender).toBe("Men");

      const menRecs = menRes.body.data.recommendations;
      expect(menRecs.map((r) => r.slot)).toEqual(
        expect.arrayContaining(["Top", "Outerwear", "Footwear"])
      );
      for (const rec of menRecs) {
        expect(["Men", "Unisex"]).toContain(rec.product.gender);
        expect(rec.product.id).not.toBe(womensBlouse._id.toString());
        expect(rec.product.category).not.toBe("Books");
      }

      // 2. Women's Jeans -> must ONLY suggest Women or Unisex clothing (never Men's shirt/blazer)
      const womenRes = await request(app).get(
        `/api/products/${womensJeans._id}/complete-outfit`
      );
      expect(womenRes.status).toBe(200);
      expect(womenRes.body.data.anchorProduct.gender).toBe("Women");
      for (const rec of womenRes.body.data.recommendations) {
        expect(["Women", "Unisex"]).toContain(rec.product.gender);
        expect(rec.product.id).not.toBe(shirtProduct._id.toString());
        expect(rec.product.id).not.toBe(jacketProduct._id.toString());
      }

      // 3. Book Item -> returns Companion Reads (isApparel: false), not trousers/shirts
      const bookRes = await request(app).get(
        `/api/products/${bookItem._id}/complete-outfit`
      );
      expect(bookRes.status).toBe(200);
      expect(bookRes.body.data.isApparel).toBe(false);
    });
  });

  // =========================================================================
  // 4. Buyer–Seller Chat & Personal Body/Skin-Tone Stylist Engine
  // =========================================================================
  describe("Chat with Seller & Personal Body/Skin-Tone Stylist", () => {
    test("Buyer starts product chat with Seller, tracks unread counts, and blocks non-participants (403)", async () => {
      const startRes = await request(app)
        .post("/api/chats/start")
        .set("Authorization", `Bearer ${buyerToken}`)
        .send({
          sellerId: sellerMir._id.toString(),
          productId: trousersProduct._id.toString(),
          initialMessage: "Hi Mir, what is the inseam length on these charcoal trousers?"
        });

      expect(startRes.status).toBe(201);
      const convId = startRes.body.data.id;
      expect(startRes.body.data.productContext.title).toBe(trousersProduct.title);

      // Seller Mir sees 1 unread message
      const sellerInbox = await request(app)
        .get("/api/chats")
        .set("Authorization", `Bearer ${sellerMirToken}`);
      expect(sellerInbox.status).toBe(200);
      expect(sellerInbox.body.totalUnread).toBe(1);

      // Non-participant Seller Fatima is blocked with 403 Forbidden
      const intruderRes = await request(app)
        .get(`/api/chats/${convId}/messages`)
        .set("Authorization", `Bearer ${sellerFatimaToken}`);
      expect(intruderRes.status).toBe(403);

      // Seller Mir opens thread (clears unread) and replies
      const threadRes = await request(app)
        .get(`/api/chats/${convId}/messages`)
        .set("Authorization", `Bearer ${sellerMirToken}`);
      expect(threadRes.status).toBe(200);
      expect(threadRes.body.data.messages).toHaveLength(1);

      const replyRes = await request(app)
        .post(`/api/chats/${convId}/messages`)
        .set("Authorization", `Bearer ${sellerMirToken}`)
        .send({ text: "Inseam is 31 inches and hem has 1.5 inches spare fabric!" });
      expect(replyRes.status).toBe(201);
    });

    test("POST /api/stylist/recommend estimates sizes and curates gender-safe outfits for body & skin tone", async () => {
      const womensDress = await Product.create({
        productCode: "RW-599",
        title: "Women's Emerald Silk Midi Wrap Dress",
        description: "Botanical emerald silk wrap dress tailored for women.",
        category: "Dresses",
        gender: "Women",
        size: "S",
        condition: "New with Tags",
        price: 5200,
        quantity: 1,
        imageUrl: "https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?w=800",
        sellerId: sellerFatima._id,
        sellerName: sellerFatima.name
      });

      const res = await request(app)
        .post("/api/stylist/recommend")
        .send({
          gender: "Men",
          heightCm: 178,
          weightKg: 78,
          bodyType: "Athletic",
          skinTone: "Wheatish-Warm",
          occasion: "Smart-Casual"
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.profileSummary.recommendedTopSize).toBeDefined();
      expect(res.body.data.profileSummary.recommendedWaistSize).toBeDefined();
      expect(res.body.data.curatedOutfit.length).toBeGreaterThanOrEqual(3);

      // Must strictly exclude Women's dresses/items for Men's profile
      for (const item of res.body.data.curatedOutfit) {
        expect(["Men", "Unisex"]).toContain(item.product.gender);
        expect(item.product.id).not.toBe(womensDress._id.toString());
      }
    });
  });
});
