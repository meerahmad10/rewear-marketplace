import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import app from "./app.js";
import { connectDB } from "./config/db.js";
import { seedDatabaseIfEmpty } from "./config/seedDB.js";
import User from "./models/User.js";
import Product from "./models/Product.js";
import Order from "./models/Order.js";

async function runSecurityAndMongoTests() {
  console.log("=================================================================");
  console.log("  STARTING REWEAR MONGODB & WEB SECURITY VERIFICATION SUITE");
  console.log("=================================================================\n");

  let passed = 0;
  let failed = 0;

  function assert(condition, testName, details = "") {
    if (condition) {
      console.log(`[PASS] ${testName}`);
      passed++;
    } else {
      console.error(`[FAIL] ${testName}${details ? ` -> ${details}` : ""}`);
      failed++;
    }
  }

  // 1. Connect to MongoDB and seed
  await connectDB();
  await seedDatabaseIfEmpty(true);

  const TEST_PORT = 5055;
  const server = app.listen(TEST_PORT);
  const BASE = `http://127.0.0.1:${TEST_PORT}`;

  try {
    // -------------------------------------------------------------
    // Test 1: Health check & Database Status
    // -------------------------------------------------------------
    const healthRes = await fetch(`${BASE}/api/health`).then(r => r.json());
    assert(
      healthRes.status === "ok" && healthRes.database.includes("rewear"),
      "Test 1: Health check confirms connected to local MongoDB 'rewear'"
    );

    // -------------------------------------------------------------
    // Test 2: Database Persistence & Password Hashing Verification
    // -------------------------------------------------------------
    const mirInDb = await User.findOne({ email: "mir@rewear.pk" }).select("+password");
    assert(
      mirInDb && mirInDb.password && mirInDb.password.startsWith("$2"),
      "Test 2a: Passwords in MongoDB are securely hashed with bcrypt (never plaintext)"
    );

    const isMatch = await bcrypt.compare("demo123", mirInDb.password);
    assert(isMatch, "Test 2b: Bcrypt correctly verifies user password hash for seller Mir");

    // -------------------------------------------------------------
    // Test 3: NoSQL Injection Defense ($ne and $gt operator injection)
    // -------------------------------------------------------------
    const noSqlAttack1 = await fetch(`${BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: { $ne: null }, password: { $ne: null } })
    });
    const attack1Data = await noSqlAttack1.json();
    assert(
      noSqlAttack1.status === 400 && attack1Data.success === false,
      "Test 3a: NoSQL injection attempt ({ $ne: null }) is blocked and rejected with HTTP 400"
    );

    const noSqlAttack2 = await fetch(`${BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: { $gt: "" }, password: "any" })
    });
    assert(
      noSqlAttack2.status === 400,
      "Test 3b: NoSQL injection attempt ({ $gt: '' }) is sanitized and rejected with HTTP 400"
    );

    // -------------------------------------------------------------
    // Test 4: Input Validation: Allowlist Validation vs Blocklist Validation
    // -------------------------------------------------------------
    const invalidRoleRes = await fetch(`${BASE}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Hacker User",
        email: "hacker@test.com",
        password: "password123",
        role: "Administrator" // Not in allowlist ['Buyer', 'Seller']
      })
    });
    assert(
      invalidRoleRes.status === 400,
      "Test 4a: Allowlist Validation rejects non-allowed role 'Administrator'"
    );

    const invalidEmailRes = await fetch(`${BASE}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Hacker User",
        email: "invalid-email-format-without-at",
        password: "password123",
        role: "Buyer"
      })
    });
    assert(
      invalidEmailRes.status === 400,
      "Test 4b: Server-side validation rejects malformed email address"
    );

    // -------------------------------------------------------------
    // Test 5: Pakistani Accounts Authentication & Secure Cookie Attributes
    // -------------------------------------------------------------
    const buyerLoginRes = await fetch(`${BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "hamza@rewear.pk", password: "demo123" })
    });
    const buyerLoginData = await buyerLoginRes.json();
    const setCookieHeader = buyerLoginRes.headers.get("set-cookie") || "";

    assert(
      buyerLoginRes.status === 200 && buyerLoginData.user.name === "Hamza Khan",
      "Test 5a: Pakistani Buyer (Hamza Khan <hamza@rewear.pk>) login succeeds"
    );

    assert(
      setCookieHeader.toLowerCase().includes("httponly"),
      "Test 5b: Authentication cookie includes 'HttpOnly' attribute (defends against XSS theft)"
    );

    assert(
      setCookieHeader.toLowerCase().includes("samesite"),
      "Test 5c: Authentication cookie includes 'SameSite' attribute (defends against CSRF)"
    );

    const buyerToken = buyerLoginData.token;

    // Login as Seller Mir
    const mirLoginRes = await fetch(`${BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "mir@rewear.pk", password: "demo123" })
    });
    const mirData = await mirLoginRes.json();
    const mirToken = mirData.token;
    assert(
      mirLoginRes.status === 200 && mirData.user.name === "Mir" && mirData.user.role === "Seller",
      "Test 5d: Pakistani Seller (Mir <mir@rewear.pk>) login succeeds with Seller role"
    );

    // -------------------------------------------------------------
    // Test 6: Role-Based Access Control (RBAC)
    // -------------------------------------------------------------
    const buyerCreateAttempt = await fetch(`${BASE}/api/products`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${buyerToken}`
      },
      body: JSON.stringify({
        title: "Unauthorized Kurta",
        description: "Should fail with 403",
        category: "Shirts",
        size: "M",
        condition: "Good",
        price: 2500,
        quantity: 1
      })
    });
    assert(
      buyerCreateAttempt.status === 403,
      "Test 6a: RBAC: Buyer attempting to create listing is blocked with HTTP 403 Forbidden"
    );

    // Seller Mir creates a product listing
    const mirCreateRes = await fetch(`${BASE}/api/products`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${mirToken}`
      },
      body: JSON.stringify({
        title: "Embroidered Cotton Kurta",
        description: "Pure cotton tailored kurta with fine thread embroidery.",
        category: "Shirts",
        size: "M",
        condition: "New with Tags",
        price: 3200,
        quantity: 3,
        imageUrl: "https://images.unsplash.com/photo-1596755094514-f87e34085b2c"
      })
    });
    const createdProduct = await mirCreateRes.json();
    assert(
      mirCreateRes.status === 201 && createdProduct.data.sellerName === "Mir",
      "Test 6b: RBAC: Seller Mir successfully creates a product listing in PKR"
    );
    const createdProductId = createdProduct.data.id;

    // -------------------------------------------------------------
    // Test 7: Resource Ownership Authorization
    // -------------------------------------------------------------
    // Login as Seller Fatima
    const fatimaLogin = await fetch(`${BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "fatima@rewear.pk", password: "demo123" })
    });
    const fatimaToken = (await fatimaLogin.json()).token;

    // Fatima attempts to edit Mir's product listing
    const editOtherSellerRes = await fetch(`${BASE}/api/products/${createdProductId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${fatimaToken}`
      },
      body: JSON.stringify({
        title: "Maliciously Modified Title",
        description: "Updated description",
        category: "Shirts",
        size: "M",
        condition: "Good",
        price: 1500,
        quantity: 1
      })
    });
    assert(
      editOtherSellerRes.status === 403,
      "Test 7a: Ownership Check: Seller Fatima cannot edit Seller Mir's listing (HTTP 403 Forbidden)"
    );

    // Fatima attempts to delete Mir's product listing
    const deleteOtherSellerRes = await fetch(`${BASE}/api/products/${createdProductId}`, {
      method: "DELETE",
      headers: {
        "Authorization": `Bearer ${fatimaToken}`
      }
    });
    assert(
      deleteOtherSellerRes.status === 403,
      "Test 7b: Ownership Check: Seller Fatima cannot delete Seller Mir's listing (HTTP 403 Forbidden)"
    );

    // -------------------------------------------------------------
    // Test 8: Cross-Site Scripting (XSS) Sanitization
    // -------------------------------------------------------------
    const xssProductRes = await fetch(`${BASE}/api/products`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${mirToken}`
      },
      body: JSON.stringify({
        title: "XSS Test Shirt <script>alert('XSS')</script>",
        description: "Testing sanitization <script>stealCookies()</script> clean text.",
        category: "Shirts",
        size: "L",
        condition: "Good",
        price: 2200,
        quantity: 1
      })
    });
    const xssData = await xssProductRes.json();
    const cleanedTitle = xssData.data.title;
    const cleanedDesc = xssData.data.description;
    assert(
      !cleanedTitle.includes("<script>") && !cleanedDesc.includes("<script>"),
      "Test 8: XSS Defense: Malicious <script> tags are stripped from input strings before storage"
    );

    // -------------------------------------------------------------
    // Test 9: Authoritative Checkout & Inventory Decrement in MongoDB
    // -------------------------------------------------------------
    const orderRes = await fetch(`${BASE}/api/orders`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${buyerToken}`
      },
      body: JSON.stringify({
        buyerDetails: {
          name: "Hamza Khan",
          phone: "+92 300 1234567",
          address: "House 42, Street 8, F-7/2",
          city: "Islamabad"
        },
        items: [{ productId: createdProductId, quantity: 1 }]
      })
    });
    const orderData = await orderRes.json();
    assert(
      orderRes.status === 201 && orderData.success === true && orderData.data.totalAmount === 3200,
      "Test 9a: Order placed with authoritative server price calculation in PKR (Rs. 3,200)"
    );

    const updatedProdInDb = await Product.findById(createdProductId);
    assert(
      updatedProdInDb && updatedProdInDb.quantity === 2,
      "Test 9b: MongoDB Product inventory correctly decremented from 3 to 2"
    );

    // -------------------------------------------------------------
    // Clean up created test items
    // -------------------------------------------------------------
    await Product.findByIdAndDelete(createdProductId);
    await Product.findByIdAndDelete(xssData.data.id);
    await Order.findByIdAndDelete(orderData.data.id);

    console.log(`\n=================================================================`);
    console.log(`  VERIFICATION RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log(`=================================================================\n`);
  } finally {
    server.close();
    await mongoose.disconnect();
  }
}

runSecurityAndMongoTests().catch(err => {
  console.error("Test execution failed with fatal error:", err);
  process.exit(1);
});
