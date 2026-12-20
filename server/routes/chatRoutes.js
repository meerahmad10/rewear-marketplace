import express from "express";
import mongoose from "mongoose";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import Product from "../models/Product.js";
import User from "../models/User.js";
import { authenticate } from "../middleware/auth.js";

const router = express.Router();

function isParticipant(conversation, userId) {
  const uid = userId.toString();
  return (
    conversation.buyerId.toString() === uid ||
    conversation.sellerId.toString() === uid
  );
}

/**
 * GET /api/chats
 * Returns all conversations for the signed-in user + total unread badge count
 */
router.get("/", authenticate, async (req, res, next) => {
  try {
    const uid = req.user._id;
    const conversations = await Conversation.find({
      $or: [{ buyerId: uid }, { sellerId: uid }]
    }).sort({ lastMessageAt: -1 });

    let totalUnread = 0;
    const serialized = conversations.map((conv) => {
      const json = conv.toJSON();
      const isBuyerSide = conv.buyerId.toString() === uid.toString();
      const myUnread = isBuyerSide ? conv.unreadByBuyer : conv.unreadBySeller;
      totalUnread += myUnread || 0;
      return {
        ...json,
        myUnread: myUnread || 0,
        partnerName: isBuyerSide ? conv.sellerName : conv.buyerName,
        partnerRole: isBuyerSide ? "Seller" : "Buyer"
      };
    });

    res.json({
      success: true,
      totalUnread,
      count: serialized.length,
      data: serialized
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/chats/start
 * Starts or resumes a conversation between the current user and a seller, optionally attaching a product
 */
router.post("/start", authenticate, async (req, res, next) => {
  try {
    const { sellerId, productId, initialMessage } = req.body;

    if (!sellerId || !mongoose.Types.ObjectId.isValid(sellerId)) {
      return res.status(400).json({
        success: false,
        message: "A valid seller ID is required to start a conversation."
      });
    }

    if (sellerId.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: "You cannot start a chat with your own account."
      });
    }

    const sellerUser = await User.findById(sellerId);
    if (!sellerUser) {
      return res.status(404).json({
        success: false,
        message: "Seller account not found."
      });
    }

    let productDoc = null;
    if (productId && mongoose.Types.ObjectId.isValid(productId)) {
      productDoc = await Product.findById(productId);
    }

    // Normalize pair order so buyerId / sellerId stays unique
    const buyerId = req.user._id;
    const buyerName = req.user.name;

    let conversation = await Conversation.findOne({
      $or: [
        { buyerId, sellerId: sellerUser._id },
        { buyerId: sellerUser._id, sellerId: buyerId }
      ]
    });

    if (!conversation) {
      conversation = new Conversation({
        buyerId,
        buyerName,
        sellerId: sellerUser._id,
        sellerName: sellerUser.name,
        productContext: productDoc
          ? {
              productId: productDoc._id,
              productCode: productDoc.productCode,
              title: productDoc.title,
              price: productDoc.price,
              imageUrl: productDoc.imageUrl
            }
          : undefined,
        lastMessageText: "",
        lastMessageAt: new Date()
      });
      await conversation.save();
    } else if (productDoc) {
      conversation.productContext = {
        productId: productDoc._id,
        productCode: productDoc.productCode,
        title: productDoc.title,
        price: productDoc.price,
        imageUrl: productDoc.imageUrl
      };
      await conversation.save();
    }

    // Optionally post initial message if provided
    if (initialMessage && typeof initialMessage === "string" && initialMessage.trim()) {
      const cleanText = initialMessage.trim().slice(0, 1000);
      const msg = new Message({
        conversationId: conversation._id,
        senderId: req.user._id,
        senderName: req.user.name,
        senderRole: req.user.role,
        text: cleanText,
        productTag: productDoc
          ? {
              productId: productDoc._id.toString(),
              title: productDoc.title,
              price: productDoc.price
            }
          : undefined
      });
      await msg.save();

      const isBuyerSide = conversation.buyerId.toString() === req.user._id.toString();
      conversation.lastMessageText = cleanText;
      conversation.lastMessageAt = new Date();
      if (isBuyerSide) {
        conversation.unreadBySeller = (conversation.unreadBySeller || 0) + 1;
      } else {
        conversation.unreadByBuyer = (conversation.unreadByBuyer || 0) + 1;
      }
      await conversation.save();
    }

    return res.status(201).json({
      success: true,
      data: conversation.toJSON()
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/chats/:id/messages
 * Fetches messages for a conversation and clears unread count for the viewer
 */
router.get("/:id/messages", authenticate, async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, message: "Conversation not found." });
    }

    const conversation = await Conversation.findById(req.params.id);
    if (!conversation) {
      return res.status(404).json({ success: false, message: "Conversation not found." });
    }

    if (!isParticipant(conversation, req.user._id)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: You are not a participant in this conversation."
      });
    }

    const isBuyerSide = conversation.buyerId.toString() === req.user._id.toString();
    if (isBuyerSide && conversation.unreadByBuyer > 0) {
      conversation.unreadByBuyer = 0;
      await conversation.save();
    } else if (!isBuyerSide && conversation.unreadBySeller > 0) {
      conversation.unreadBySeller = 0;
      await conversation.save();
    }

    const messages = await Message.find({ conversationId: conversation._id }).sort({
      createdAt: 1
    });

    res.json({
      success: true,
      data: {
        conversation: {
          ...conversation.toJSON(),
          partnerName: isBuyerSide ? conversation.sellerName : conversation.buyerName,
          partnerRole: isBuyerSide ? "Seller" : "Buyer"
        },
        messages: messages.map((m) => m.toJSON())
      }
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/chats/:id/messages
 * Sends a new message inside an existing conversation
 */
router.post("/:id/messages", authenticate, async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, message: "Conversation not found." });
    }

    const { text } = req.body;
    if (!text || typeof text !== "string" || !text.trim()) {
      return res.status(400).json({
        success: false,
        message: "Message text is required."
      });
    }

    const conversation = await Conversation.findById(req.params.id);
    if (!conversation) {
      return res.status(404).json({ success: false, message: "Conversation not found." });
    }

    if (!isParticipant(conversation, req.user._id)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: You are not a participant in this conversation."
      });
    }

    const cleanText = text.trim().slice(0, 1000);
    const newMsg = new Message({
      conversationId: conversation._id,
      senderId: req.user._id,
      senderName: req.user.name,
      senderRole: req.user.role,
      text: cleanText
    });
    await newMsg.save();

    const isBuyerSide = conversation.buyerId.toString() === req.user._id.toString();
    conversation.lastMessageText = cleanText;
    conversation.lastMessageAt = new Date();
    if (isBuyerSide) {
      conversation.unreadBySeller = (conversation.unreadBySeller || 0) + 1;
    } else {
      conversation.unreadByBuyer = (conversation.unreadByBuyer || 0) + 1;
    }
    await conversation.save();

    res.status(201).json({
      success: true,
      data: newMsg.toJSON()
    });
  } catch (err) {
    next(err);
  }
});

export default router;
