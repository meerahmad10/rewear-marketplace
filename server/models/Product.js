import mongoose from "mongoose";
import crypto from "crypto";
import {
  computeCnnEmbeddingsForProduct,
  inferProductGender
} from "../modules/ai/outfitRecommender.js";

export const VALID_CATEGORIES = [
  "Shirts",
  "T-shirts",
  "Trousers",
  "Jeans",
  "Dresses",
  "Jackets",
  "Shoes",
  "Accessories",
  "Books"
];

export const VALID_GENDERS = ["Men", "Women", "Unisex"];

export const VALID_CONDITIONS = [
  "New with Tags",
  "Like New",
  "Good",
  "Fair"
];

function generateProductCode() {
  const suffix = crypto.randomBytes(2).toString("hex").toUpperCase();
  const num = Math.floor(100 + Math.random() * 900);
  return `RW-${num}${suffix}`;
}

const productSchema = new mongoose.Schema(
  {
    productCode: {
      type: String,
      unique: true,
      sparse: true,
      uppercase: true,
      trim: true,
      index: true
    },
    title: {
      type: String,
      required: [true, "Product title is required."],
      trim: true,
      minlength: [3, "Title must be at least 3 characters."],
      maxlength: [120, "Title cannot exceed 120 characters."]
    },
    description: {
      type: String,
      required: [true, "Description is required."],
      trim: true,
      minlength: [10, "Description must be at least 10 characters."],
      maxlength: [2000, "Description cannot exceed 2000 characters."]
    },
    category: {
      type: String,
      required: [true, "Category is required."],
      enum: {
        values: VALID_CATEGORIES,
        message: `Category must be one of: ${VALID_CATEGORIES.join(", ")}`
      }
    },
    gender: {
      type: String,
      enum: {
        values: VALID_GENDERS,
        message: `Gender must be one of: ${VALID_GENDERS.join(", ")}`
      },
      index: true
    },
    size: {
      type: String,
      required: [true, "Size is required."],
      trim: true,
      maxlength: [30, "Size must be 30 characters or fewer."]
    },
    condition: {
      type: String,
      required: [true, "Condition is required."],
      enum: {
        values: VALID_CONDITIONS,
        message: `Condition must be one of: ${VALID_CONDITIONS.join(", ")}`
      }
    },
    price: {
      type: Number,
      required: [true, "Price is required."],
      min: [0.01, "Price must be a positive number greater than 0."]
    },
    quantity: {
      type: Number,
      required: [true, "Quantity is required."],
      min: [0, "Quantity cannot be negative."],
      validate: {
        validator: Number.isInteger,
        message: "Quantity must be an integer."
      }
    },
    initialQuantity: {
      type: Number,
      min: [1, "Initial capacity must be at least 1."]
    },
    imageUrl: {
      type: String,
      required: [true, "Image URL is required."],
      trim: true
    },
    sellerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Seller ID is required."],
      index: true
    },
    sellerName: {
      type: String,
      required: [true, "Seller name is required."],
      trim: true
    },
    status: {
      type: String,
      enum: ["available", "sold"],
      default: "available",
      index: true
    },
    aiMetadata: {
      dominantStyle: { type: String },
      colorLabel: { type: String },
      colorFamily: { type: String },
      cnnPredictedCategory: { type: String },
      engine: { type: String },
      embedding: { type: [Number], default: [] },
      queryEmbedding: { type: [Number], default: [] },
      keyEmbedding: { type: [Number], default: [] }
    }
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        ret.id = ret._id.toString();
        ret.sellerId = ret.sellerId?.toString ? ret.sellerId.toString() : ret.sellerId;
        delete ret._id;
        delete ret.__v;
        return ret;
      }
    }
  }
);

productSchema.pre("save", async function () {
  if (!this.productCode) {
    this.productCode = generateProductCode();
  }
  if (!this.gender || !VALID_GENDERS.includes(this.gender)) {
    this.gender = inferProductGender(this);
  }
  if (this.category === "Dresses") {
    this.gender = "Women";
  }
  if (!this.initialQuantity || this.quantity > this.initialQuantity) {
    this.initialQuantity = Math.max(this.quantity || 1, 1);
  }
  if (this.quantity <= 0) {
    this.status = "sold";
    this.quantity = 0;
  }

  const shouldComputeEmbeddings =
    this.isNew ||
    this.isModified("imageUrl") ||
    this.isModified("title") ||
    this.isModified("description") ||
    this.isModified("category") ||
    !this.aiMetadata?.queryEmbedding?.length;

  if (shouldComputeEmbeddings) {
    const features = await computeCnnEmbeddingsForProduct(this);
    this.aiMetadata = {
      dominantStyle: features.dominantStyle,
      colorLabel: features.colorLabel,
      colorFamily: features.colorFamily,
      cnnPredictedCategory: features.cnnPredictedCategory || this.category,
      engine: features.engine,
      embedding: features.embedding,
      queryEmbedding: features.queryEmbedding,
      keyEmbedding: features.keyEmbedding
    };
  }
});

export const Product = mongoose.model("Product", productSchema);
export default Product;
