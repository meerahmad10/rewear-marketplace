import express from "express";
import mongoose from "mongoose";
import Product, {
  VALID_CATEGORIES,
  VALID_CONDITIONS,
  VALID_GENDERS
} from "../models/Product.js";
import { authenticate, requireRole } from "../middleware/auth.js";
import {
  cacheGet,
  cacheSet,
  cacheInvalidatePrefix
} from "../modules/cache/redisCache.js";
import {
  recommendOutfitForProduct,
  inferProductGender
} from "../modules/ai/outfitRecommender.js";

const router = express.Router();

const DEFAULT_IMAGE =
  "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=800&q=80";

const ALLOWED_SORT_OPTIONS = ["newest", "price-asc", "price-desc"];

// Immutable fields that trigger 422 READ_ONLY_FIELD on PATCH
const READ_ONLY_FIELDS = [
  "productCode",
  "code",
  "_id",
  "id",
  "sellerId",
  "sellerName",
  "createdAt",
  "updatedAt"
];

/**
 * Helper to look up a product by MongoDB ObjectId OR by uppercase productCode (e.g. RW-101)
 */
async function findProductByIdentifier(identifier) {
  if (!identifier || typeof identifier !== "string") return null;
  if (mongoose.Types.ObjectId.isValid(identifier)) {
    const byId = await Product.findById(identifier);
    if (byId) return byId;
  }
  return Product.findOne({ productCode: identifier.trim().toUpperCase() });
}

/**
 * Invalidate product, outfit recommendation, and seller caches on any inventory mutation
 */
async function invalidateMarketplaceCaches() {
  await Promise.all([
    cacheInvalidatePrefix("products:"),
    cacheInvalidatePrefix("outfit:"),
    cacheInvalidatePrefix("seller:")
  ]);
}

/**
 * Full input validation (POST / PUT)
 */
function validateProductInput(body) {
  const errors = [];
  const { title, description, category, gender, size, condition, price, quantity, imageUrl } = body;

  if (!title || typeof title !== "string" || !title.trim() || title.trim().length < 3) {
    errors.push("Product title must be at least 3 characters.");
  }
  if (!description || typeof description !== "string" || !description.trim() || description.trim().length < 10) {
    errors.push("Description must be at least 10 characters.");
  }
  if (!category || !VALID_CATEGORIES.includes(category)) {
    errors.push(`Category must be selected from allowlist: ${VALID_CATEGORIES.join(", ")}`);
  }
  if (gender !== undefined && gender !== "" && !VALID_GENDERS.includes(gender)) {
    errors.push(`Gender must be selected from allowlist: ${VALID_GENDERS.join(", ")}`);
  }
  if (!size || typeof size !== "string" || !size.trim()) {
    errors.push("Size is required (e.g., S, M, L, 32, Paperback).");
  }
  if (!condition || !VALID_CONDITIONS.includes(condition)) {
    errors.push(`Condition must be selected from allowlist: ${VALID_CONDITIONS.join(", ")}`);
  }

  const numPrice = parseFloat(price);
  if (isNaN(numPrice) || numPrice <= 0) {
    errors.push("Price must be a positive number greater than 0.");
  }

  const numQty = parseInt(quantity, 10);
  if (isNaN(numQty) || numQty < 0) {
    errors.push("Quantity must be a valid non-negative integer.");
  }

  const resolvedGender =
    category === "Dresses"
      ? "Women"
      : VALID_GENDERS.includes(gender)
      ? gender
      : inferProductGender(body);

  return {
    isValid: errors.length === 0,
    errors,
    data: {
      title: title ? title.trim() : "",
      description: description ? description.trim() : "",
      category,
      gender: resolvedGender,
      size: size ? size.trim() : "",
      condition,
      price: numPrice,
      quantity: numQty,
      imageUrl:
        imageUrl && typeof imageUrl === "string" && imageUrl.trim()
          ? imageUrl.trim()
          : DEFAULT_IMAGE
    }
  };
}

/**
 * Partial input validation for PATCH /api/products/:id
 */
function validatePartialProductInput(body) {
  const errors = [];
  const updates = {};

  const allowedMutableFields = [
    "title",
    "description",
    "category",
    "gender",
    "size",
    "condition",
    "price",
    "quantity",
    "imageUrl",
    "status"
  ];

  const providedKeys = Object.keys(body || {});
  if (providedKeys.length === 0) {
    errors.push("At least one updatable field must be provided.");
  }

  for (const key of providedKeys) {
    if (!allowedMutableFields.includes(key)) {
      errors.push(`Field '${key}' is not recognized or cannot be updated.`);
    }
  }

  if (body.title !== undefined) {
    if (typeof body.title !== "string" || body.title.trim().length < 3) {
      errors.push("Product title must be at least 3 characters.");
    } else {
      updates.title = body.title.trim();
    }
  }

  if (body.description !== undefined) {
    if (typeof body.description !== "string" || body.description.trim().length < 10) {
      errors.push("Description must be at least 10 characters.");
    } else {
      updates.description = body.description.trim();
    }
  }

  if (body.category !== undefined) {
    if (!VALID_CATEGORIES.includes(body.category)) {
      errors.push(`Category must be selected from allowlist: ${VALID_CATEGORIES.join(", ")}`);
    } else {
      updates.category = body.category;
    }
  }

  if (body.gender !== undefined) {
    if (!VALID_GENDERS.includes(body.gender)) {
      errors.push(`Gender must be selected from allowlist: ${VALID_GENDERS.join(", ")}`);
    } else {
      updates.gender = body.gender;
    }
  }

  if (body.size !== undefined) {
    if (typeof body.size !== "string" || !body.size.trim()) {
      errors.push("Size must be a non-empty string.");
    } else {
      updates.size = body.size.trim();
    }
  }

  if (body.condition !== undefined) {
    if (!VALID_CONDITIONS.includes(body.condition)) {
      errors.push(`Condition must be selected from allowlist: ${VALID_CONDITIONS.join(", ")}`);
    } else {
      updates.condition = body.condition;
    }
  }

  if (body.price !== undefined) {
    const numPrice = Number(body.price);
    if (Number.isNaN(numPrice) || numPrice <= 0) {
      errors.push("Price must be a positive number greater than 0.");
    } else {
      updates.price = numPrice;
    }
  }

  if (body.quantity !== undefined) {
    const numQty = Number(body.quantity);
    if (!Number.isInteger(numQty) || numQty < 0) {
      errors.push("Quantity must be a non-negative integer.");
    } else {
      updates.quantity = numQty;
    }
  }

  if (body.imageUrl !== undefined) {
    if (typeof body.imageUrl !== "string" || !body.imageUrl.trim()) {
      errors.push("Image URL must be a valid non-empty string.");
    } else {
      updates.imageUrl = body.imageUrl.trim();
    }
  }

  if (body.status !== undefined) {
    if (!["available", "sold"].includes(body.status)) {
      errors.push("Status must be either 'available' or 'sold'.");
    } else {
      updates.status = body.status;
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    updates
  };
}

function escapeRegex(text) {
  return text.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&");
}

function buildSortedQueryCacheKey(queryObj = {}) {
  const entries = Object.entries(queryObj)
    .filter(([, val]) => val !== undefined && val !== "")
    .sort(([a], [b]) => a.localeCompare(b));
  return entries.map(([k, v]) => `${k}=${v}`).join("&") || "all";
}

/**
 * GET /api/products
 * Browse, search, filter, sort, and optionally paginate listings with Redis Cache
 */
router.get("/", async (req, res, next) => {
  try {
    const cacheKey = `products:list:${buildSortedQueryCacheKey(req.query)}`;
    const cached = await cacheGet(cacheKey);
    if (cached) {
      res.setHeader("X-Cache", "HIT");
      return res.json({
        ...cached.value,
        cache: { status: "HIT", provider: cached.provider }
      });
    }

    const {
      query,
      category,
      gender,
      condition,
      size,
      minPrice,
      maxPrice,
      status,
      sort,
      page,
      limit
    } = req.query;

    const mongoQuery = {};

    if (status && ["available", "sold"].includes(status)) {
      mongoQuery.status = status;
    }

    if (category && category !== "All" && VALID_CATEGORIES.includes(category)) {
      mongoQuery.category = category;
    }

    if (gender && gender !== "All" && VALID_GENDERS.includes(gender)) {
      mongoQuery.gender = gender;
    }

    if (condition && condition !== "All" && VALID_CONDITIONS.includes(condition)) {
      mongoQuery.condition = condition;
    }

    if (size && size !== "All" && typeof size === "string") {
      mongoQuery.size = new RegExp(`^${escapeRegex(size.trim())}$`, "i");
    }

    if (
      (minPrice !== undefined && minPrice !== "") ||
      (maxPrice !== undefined && maxPrice !== "")
    ) {
      mongoQuery.price = {};
      if (minPrice !== undefined && minPrice !== "") {
        const min = parseFloat(minPrice);
        if (!isNaN(min) && min >= 0) {
          mongoQuery.price.$gte = min;
        }
      }
      if (maxPrice !== undefined && maxPrice !== "") {
        const max = parseFloat(maxPrice);
        if (!isNaN(max) && max >= 0) {
          mongoQuery.price.$lte = max;
        }
      }
      if (Object.keys(mongoQuery.price).length === 0) {
        delete mongoQuery.price;
      }
    }

    if (query && typeof query === "string" && query.trim()) {
      const safeKeyword = escapeRegex(query.trim());
      const searchRegex = new RegExp(safeKeyword, "i");
      mongoQuery.$or = [
        { title: searchRegex },
        { description: searchRegex },
        { category: searchRegex },
        { sellerName: searchRegex },
        { productCode: searchRegex }
      ];
    }

    const sortOption = ALLOWED_SORT_OPTIONS.includes(sort) ? sort : "newest";
    let sortCriteria = { createdAt: -1 };
    if (sortOption === "price-asc") {
      sortCriteria = { price: 1 };
    } else if (sortOption === "price-desc") {
      sortCriteria = { price: -1 };
    }

    const totalCount = await Product.countDocuments(mongoQuery);

    let dbQuery = Product.find(mongoQuery).sort(sortCriteria);
    let pagination = null;

    if (page !== undefined || limit !== undefined) {
      const pageNum = Math.max(1, parseInt(page, 10) || 1);
      const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
      dbQuery = dbQuery.skip((pageNum - 1) * limitNum).limit(limitNum);
      pagination = {
        total: totalCount,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.max(1, Math.ceil(totalCount / limitNum))
      };
    }

    const products = await dbQuery;
    const serialized = products.map((p) => p.toJSON());

    const payload = {
      success: true,
      count: serialized.length,
      total: totalCount,
      ...(pagination ? { pagination } : {}),
      data: serialized
    };

    await cacheSet(cacheKey, payload, 120);
    res.setHeader("X-Cache", "MISS");

    res.json({
      ...payload,
      cache: { status: "MISS" }
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/products/:id/complete-outfit
 * AI Outfit Recommender ("Complete the Outfit") with Redis caching
 */
router.get("/:id/complete-outfit", async (req, res, next) => {
  try {
    const identifier = req.params.id;
    const cacheKey = `outfit:recs:${identifier}`;

    const cached = await cacheGet(cacheKey);
    if (cached) {
      res.setHeader("X-Cache", "HIT");
      return res.json({
        ...cached.value,
        cache: { status: "HIT", provider: cached.provider }
      });
    }

    const anchorProduct = await findProductByIdentifier(identifier);
    if (!anchorProduct) {
      return res.status(404).json({
        success: false,
        message: "Product not found."
      });
    }

    const availableInventory = await Product.find({
      status: "available",
      quantity: { $gt: 0 },
      _id: { $ne: anchorProduct._id }
    });

    const outfitResult = recommendOutfitForProduct(anchorProduct, availableInventory);

    const payload = {
      success: true,
      data: outfitResult
    };

    await cacheSet(cacheKey, payload, 1800);
    res.setHeader("X-Cache", "MISS");

    res.json({
      ...payload,
      cache: { status: "MISS" }
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/products/:id
 * Single product detail lookup (supports MongoDB ObjectId or productCode)
 */
router.get("/:id", async (req, res, next) => {
  try {
    const identifier = req.params.id;
    const cacheKey = `products:item:${identifier}`;

    const cached = await cacheGet(cacheKey);
    if (cached) {
      res.setHeader("X-Cache", "HIT");
      return res.json({
        ...cached.value,
        cache: { status: "HIT", provider: cached.provider }
      });
    }

    const product = await findProductByIdentifier(identifier);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found."
      });
    }

    const payload = {
      success: true,
      data: product.toJSON()
    };

    await cacheSet(cacheKey, payload, 300);
    res.setHeader("X-Cache", "MISS");

    res.json({
      ...payload,
      cache: { status: "MISS" }
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/products
 * Protected (Seller or Admin) - Create new listing
 */
router.post("/", authenticate, requireRole("Seller", "Admin"), async (req, res, next) => {
  try {
    const validation = validateProductInput(req.body);
    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        message: "Invalid product input.",
        errors: validation.errors
      });
    }

    const newProduct = new Product({
      ...validation.data,
      ...(req.body.productCode ? { productCode: String(req.body.productCode).trim().toUpperCase() } : {}),
      sellerId: req.user._id,
      sellerName: req.user.name,
      status: validation.data.quantity > 0 ? "available" : "sold"
    });

    await newProduct.save();
    await invalidateMarketplaceCaches();

    res.status(201).json({
      success: true,
      message: "Garment listed successfully.",
      data: newProduct.toJSON()
    });
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/products/:id
 * Protected (Seller owner or Admin) - Full replacement update
 */
router.put("/:id", authenticate, requireRole("Seller", "Admin"), async (req, res, next) => {
  try {
    const product = await findProductByIdentifier(req.params.id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found."
      });
    }

    if (req.user.role !== "Admin" && product.sellerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized: You can only edit your own listings."
      });
    }

    const validation = validateProductInput(req.body);
    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        message: "Invalid product update.",
        errors: validation.errors
      });
    }

    Object.assign(product, validation.data);
    product.status = validation.data.quantity > 0 ? "available" : "sold";

    await product.save();
    await invalidateMarketplaceCaches();

    res.json({
      success: true,
      message: "Listing updated successfully.",
      data: product.toJSON()
    });
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/products/:id
 * Partial update endpoint supporting ObjectId or productCode (e.g. /api/products/RW-101)
 * Enforces:
 * - 403 Forbidden for Buyers or non-owner Sellers (Admin or Owner Seller allowed)
 * - 404 Not Found for unknown product ID / code
 * - 422 Unprocessable Entity (code: READ_ONLY_FIELD) when attempting to mutate immutable fields
 * - 200 OK with persisted partial update and Redis cache invalidation
 */
router.patch("/:id", authenticate, async (req, res, next) => {
  try {
    // 1. Role Check: Buyers cannot update marketplace products
    if (!["Admin", "Seller"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        code: "FORBIDDEN",
        message: "Forbidden: Buyer accounts are not authorized to modify product listings."
      });
    }

    // 2. Lookup product by ObjectId or productCode
    const product = await findProductByIdentifier(req.params.id);
    if (!product) {
      return res.status(404).json({
        success: false,
        code: "NOT_FOUND",
        message: `Product '${req.params.id}' was not found.`
      });
    }

    // 3. Ownership Check for Sellers (Admins have global moderation access)
    if (req.user.role !== "Admin" && product.sellerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        code: "FORBIDDEN",
        message: "Forbidden: You can only modify listings that belong to you."
      });
    }

    // 4. Read-Only Field Protection (422 Unprocessable Entity)
    const attemptedReadOnly = Object.keys(req.body || {}).filter((key) =>
      READ_ONLY_FIELDS.includes(key)
    );
    if (attemptedReadOnly.length > 0) {
      return res.status(422).json({
        success: false,
        code: "READ_ONLY_FIELD",
        fields: attemptedReadOnly,
        message: `Cannot modify immutable read-only field(s): ${attemptedReadOnly.join(", ")}.`
      });
    }

    // 5. Partial Payload Validation
    const validation = validatePartialProductInput(req.body);
    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        code: "VALIDATION_ERROR",
        message: "Invalid partial product update.",
        errors: validation.errors
      });
    }

    // 6. Apply partial updates & adjust inventory status coherence
    Object.assign(product, validation.updates);
    if (validation.updates.quantity !== undefined) {
      product.status = validation.updates.quantity > 0 ? "available" : "sold";
    } else if (validation.updates.status === "available" && product.quantity === 0) {
      product.quantity = 1;
    }

    await product.save();
    await invalidateMarketplaceCaches();

    return res.status(200).json({
      success: true,
      message: "Product updated successfully.",
      data: product.toJSON()
    });
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/products/:id/status
 * Protected (Seller owner or Admin) - Toggle status between available and sold
 */
router.patch("/:id/status", authenticate, requireRole("Seller", "Admin"), async (req, res, next) => {
  try {
    const product = await findProductByIdentifier(req.params.id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found."
      });
    }

    if (req.user.role !== "Admin" && product.sellerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized: You can only modify your own listings."
      });
    }

    const { status } = req.body;
    const newStatus = status || (product.status === "available" ? "sold" : "available");

    product.status = newStatus;
    if (newStatus === "available" && product.quantity === 0) {
      product.quantity = 1;
    }

    await product.save();
    await invalidateMarketplaceCaches();

    res.json({
      success: true,
      message: `Listing status updated to ${product.status}.`,
      data: product.toJSON()
    });
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/products/:id
 * Protected (Seller owner or Admin)
 */
router.delete("/:id", authenticate, requireRole("Seller", "Admin"), async (req, res, next) => {
  try {
    const product = await findProductByIdentifier(req.params.id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found."
      });
    }

    if (req.user.role !== "Admin" && product.sellerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized: You can only delete your own listings."
      });
    }

    await Product.findByIdAndDelete(product._id);
    await invalidateMarketplaceCaches();

    res.json({
      success: true,
      message: "Listing deleted successfully."
    });
  } catch (err) {
    next(err);
  }
});

export default router;
