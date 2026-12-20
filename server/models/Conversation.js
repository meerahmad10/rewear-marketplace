import mongoose from "mongoose";

const conversationSchema = new mongoose.Schema(
  {
    buyerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    buyerName: {
      type: String,
      required: true,
      trim: true
    },
    sellerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    sellerName: {
      type: String,
      required: true,
      trim: true
    },
    productContext: {
      productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", default: null },
      productCode: { type: String, default: null },
      title: { type: String, default: null },
      price: { type: Number, default: null },
      imageUrl: { type: String, default: null }
    },
    lastMessageText: {
      type: String,
      default: ""
    },
    lastMessageAt: {
      type: Date,
      default: Date.now,
      index: true
    },
    unreadByBuyer: {
      type: Number,
      default: 0,
      min: 0
    },
    unreadBySeller: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        ret.buyerId = ret.buyerId?.toString ? ret.buyerId.toString() : ret.buyerId;
        ret.sellerId = ret.sellerId?.toString ? ret.sellerId.toString() : ret.sellerId;
        if (ret.productContext?.productId?.toString) {
          ret.productContext.productId = ret.productContext.productId.toString();
        }
        delete ret._id;
        delete ret.__v;
        return ret;
      }
    }
  }
);

conversationSchema.index({ buyerId: 1, sellerId: 1 }, { unique: true });

export const Conversation = mongoose.model("Conversation", conversationSchema);
export default Conversation;
