import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true
    },
    title: { type: String, required: true },
    price: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 },
    imageUrl: { type: String },
    category: { type: String },
    size: { type: String },
    condition: { type: String },
    sellerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    sellerName: { type: String, required: true }
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    buyerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    buyerDetails: {
      name: { type: String, required: true, trim: true },
      phone: { type: String, required: true, trim: true },
      address: { type: String, required: true, trim: true },
      city: { type: String, required: true, trim: true },
      notes: { type: String, trim: true, default: "" }
    },
    items: [orderItemSchema],
    sellerIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        index: true
      }
    ],
    subtotalAmount: {
      type: Number,
      min: 0
    },
    shippingFee: {
      type: Number,
      default: 0,
      min: 0
    },
    deliveryMethod: {
      type: String,
      enum: ["standard", "express"],
      default: "standard"
    },
    discountAmount: {
      type: Number,
      default: 0,
      min: 0
    },
    promoCode: {
      type: String,
      default: null
    },
    payment: {
      method: {
        type: String,
        enum: ["COD", "JazzCash", "EasyPaisa", "Card"],
        default: "COD"
      },
      status: {
        type: String,
        enum: ["Cash on Delivery", "Paid", "Refunded"],
        default: "Cash on Delivery"
      },
      walletPhone: { type: String, default: null },
      cardLast4: { type: String, default: null }
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0
    },
    status: {
      type: String,
      enum: ["Placed", "Processing", "Shipped", "Completed", "Cancelled"],
      default: "Placed"
    },
    orderDate: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        ret.id = ret._id.toString();
        ret.buyerId = ret.buyerId?.toString ? ret.buyerId.toString() : ret.buyerId;
        if (Array.isArray(ret.sellerIds)) {
          ret.sellerIds = ret.sellerIds.map((s) => (s?.toString ? s.toString() : s));
        }
        if (Array.isArray(ret.items)) {
          ret.items = ret.items.map((it) => ({
            ...it,
            productId: it.productId?.toString ? it.productId.toString() : it.productId,
            sellerId: it.sellerId?.toString ? it.sellerId.toString() : it.sellerId
          }));
        }
        delete ret._id;
        delete ret.__v;
        return ret;
      }
    }
  }
);

export const Order = mongoose.model("Order", orderSchema);
export default Order;
