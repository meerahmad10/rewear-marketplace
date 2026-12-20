import express from "express";
import User from "../models/User.js";
import {
  generateToken,
  setAuthCookie,
  clearAuthCookie,
  authenticate
} from "../middleware/auth.js";

const router = express.Router();

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const ALLOWED_ROLES = ["Buyer", "Seller"];

/**
 * POST /api/auth/register
 * Server-side allowlist validation, bcrypt hashing, and secure httpOnly cookie session
 */
router.post("/register", async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    // 1. Strict Input Validation & Type Checking (Defends against injection)
    if (!name || typeof name !== "string" || name.trim().length < 2 || name.trim().length > 80) {
      return res.status(400).json({
        success: false,
        message: "Full name is required and must be between 2 and 80 characters."
      });
    }

    if (!email || typeof email !== "string" || !EMAIL_REGEX.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: "A valid email address is required (e.g., user@example.com)."
      });
    }

    if (!password || typeof password !== "string" || password.length < 6 || password.length > 128) {
      return res.status(400).json({
        success: false,
        message: "Password must be between 6 and 128 characters."
      });
    }

    // 2. Allowlist Validation for Role (Reject any unapproved role)
    if (!role || !ALLOWED_ROLES.includes(role)) {
      return res.status(400).json({
        success: false,
        message: `Role must be explicitly selected from allowlist: ${ALLOWED_ROLES.join(", ")}`
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    // 3. Check for existing account
    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: "An account with this email address already exists."
      });
    }

    // 4. Create User (password automatically hashed with bcrypt via schema pre-save hook)
    const newUser = new User({
      name: name.trim(),
      email: cleanEmail,
      password,
      role
    });

    await newUser.save();

    // 5. Generate secure JWT token
    const token = generateToken(newUser);

    // 6. Set httpOnly Secure Cookie
    setAuthCookie(res, token);

    return res.status(201).json({
      success: true,
      message: "Account registered successfully.",
      token, // Also returned for client authorization header fallback
      user: newUser.toJSON()
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/auth/login
 * Strict type checking (NoSQL injection defense), bcrypt verification, secure cookie
 */
router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // 1. Strict Type Validation - Prevents object injection like { email: { $ne: null } }
    if (!email || typeof email !== "string" || !password || typeof password !== "string") {
      return res.status(400).json({
        success: false,
        message: "Email and password must be valid text strings."
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    // 2. Find user with explicit password selection
    const user = await User.findOne({ email: cleanEmail }).select("+password");
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    // 3. Verify bcrypt password hash
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    // 4. Generate JWT token
    const token = generateToken(user);

    // 5. Attach httpOnly Secure Cookie
    setAuthCookie(res, token);

    return res.json({
      success: true,
      message: "Login successful.",
      token,
      user: user.toJSON()
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/auth/me
 * Retrieves current authenticated user session
 */
router.get("/me", authenticate, (req, res) => {
  res.json({
    success: true,
    user: req.user.toJSON()
  });
});

/**
 * POST /api/auth/logout
 * Clears secure authentication cookie
 */
router.post("/logout", (req, res) => {
  clearAuthCookie(res);
  res.json({
    success: true,
    message: "Logged out successfully."
  });
});

export default router;
