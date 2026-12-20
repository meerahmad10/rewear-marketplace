import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
      index: true
    },
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    senderName: {
      type: String,
      required: true,
      trim: true
    },
    senderRole: {
      type: String,
      required: true
    },
    text: {
      type: String,
      required: [true, "Message text cannot be empty."],
      trim: true,
      maxlength: [1000, "Message cannot exceed 1000 characters."]
    },
    productTag: {
      productId: { type: String, default: null },
      title: { type: String, default: null },
      price: { type: Number, default: null }
    }
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        ret.conversationId = ret.conversationId?.toString
          ? ret.conversationId.toString()
          : ret.conversationId;
        ret.senderId = ret.senderId?.toString ? ret.senderId.toString() : ret.senderId;
        delete ret._id;
        delete ret.__v;
        return ret;
      }
    }
  }
);

export const Message = mongoose.model("Message", messageSchema);
export default Message;
