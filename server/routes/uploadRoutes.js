import express from "express";
import multer from "multer";
import { authenticate, requireRole } from "../middleware/auth.js";
import {
  isCloudinaryConfigured,
  uploadImageBuffer
} from "../modules/media/cloudinaryService.js";

const router = express.Router();

const ALLOWED_IMAGE_MIMES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024 // 5 MB max
  },
  fileFilter(_req, file, cb) {
    if (ALLOWED_IMAGE_MIMES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Invalid file type. Only JPEG, PNG, and WebP images are allowed."));
    }
  }
});

/**
 * POST /api/upload/image
 * Protected (Seller or Admin) - Uploads garment photo to Cloudinary CDN
 */
router.post(
  "/image",
  authenticate,
  requireRole("Seller", "Admin"),
  (req, res, next) => {
    upload.single("image")(req, res, (err) => {
      if (err) {
        return res.status(400).json({
          success: false,
          message: err.message || "Image upload validation failed."
        });
      }
      next();
    });
  },
  async (req, res, next) => {
    try {
      if (!isCloudinaryConfigured()) {
        return res.status(503).json({
          success: false,
          message: "Cloudinary storage is not configured on this server."
        });
      }

      if (!req.file || !req.file.buffer) {
        return res.status(400).json({
          success: false,
          message: "Please attach an image file under the 'image' field."
        });
      }

      const uploaded = await uploadImageBuffer(req.file.buffer, "rewear/products");

      return res.status(201).json({
        success: true,
        message: "Garment photo uploaded to Cloudinary CDN.",
        data: {
          imageUrl: uploaded.url,
          publicId: uploaded.publicId,
          width: uploaded.width,
          height: uploaded.height,
          format: uploaded.format
        }
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
