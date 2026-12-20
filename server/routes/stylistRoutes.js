import express from "express";
import Product from "../models/Product.js";
import {
  generatePersonalStyleRecommendations,
  VALID_BODY_TYPES,
  VALID_SKIN_TONES
} from "../modules/ai/personalStylist.js";

const router = express.Router();

/**
 * POST /api/stylist/recommend
 * Public endpoint: Suggests personalized outfits & sizes based on gender, height, weight, body type & skin tone
 */
router.post("/recommend", async (req, res, next) => {
  try {
    const {
      gender = "Men",
      heightCm = 172,
      weightKg = 70,
      bodyType = "Regular",
      skinTone = "Wheatish-Warm",
      occasion = "All"
    } = req.body || {};

    if (!["Men", "Women"].includes(gender)) {
      return res.status(400).json({
        success: false,
        message: "Gender preference must be either 'Men' or 'Women'."
      });
    }

    if (!VALID_BODY_TYPES.includes(bodyType)) {
      return res.status(400).json({
        success: false,
        message: `Body type must be one of: ${VALID_BODY_TYPES.join(", ")}`
      });
    }

    if (!VALID_SKIN_TONES.includes(skinTone)) {
      return res.status(400).json({
        success: false,
        message: `Skin tone must be one of: ${VALID_SKIN_TONES.join(", ")}`
      });
    }

    const availableProducts = await Product.find({
      status: "available",
      quantity: { $gt: 0 },
      category: { $ne: "Books" }
    });

    const recommendations = generatePersonalStyleRecommendations(
      { gender, heightCm, weightKg, bodyType, skinTone, occasion },
      availableProducts
    );

    return res.json({
      success: true,
      data: recommendations
    });
  } catch (err) {
    next(err);
  }
});

export default router;
