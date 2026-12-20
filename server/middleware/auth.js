import jwt from "jsonwebtoken";
import User from "../models/User.js";

const JWT_SECRET = process.env.JWT_SECRET || "rewear_jwt_dev_secret_key_987654321_secure";
const COOKIE_NAME = "rewear_token";

function resolveCookieOptions() {
  const isProduction = process.env.NODE_ENV === "production";
  const sameSite = process.env.COOKIE_SAME_SITE || "lax";
  return {
    httpOnly: true,
    secure: isProduction || sameSite === "none",
    sameSite,
    path: "/"
  };
}

/**
 * Generate a signed JWT token
 */
export function generateToken(user) {
  return jwt.sign(
    {
      userId: user._id ? user._id.toString() : user.id,
      role: user.role
    },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
}

/**
 * Configure and attach secure authentication cookie to response
 */
export function setAuthCookie(res, token) {
  res.cookie(COOKIE_NAME, token, {
    ...resolveCookieOptions(),
    maxAge: 7 * 24 * 60 * 60 * 1000
  });
}

/**
 * Clear authentication cookie upon logout
 */
export function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, resolveCookieOptions());
}

/**
 * Authentication Middleware:
 * Inspects both secure httpOnly cookie (preferred) and Authorization Bearer header (fallback)
 */
export async function authenticate(req, res, next) {
  try {
    let token = null;

    // 1. Check secure httpOnly cookie first
    if (req.cookies && req.cookies[COOKIE_NAME]) {
      token = req.cookies[COOKIE_NAME];
    }
    // 2. Fall back to Authorization Bearer header
    else if (req.headers.authorization && req.headers.authorization.startsWith("Bearer ")) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication required. Please log in."
      });
    }

    // Verify token cryptographic signature
    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch {
      clearAuthCookie(res);
      return res.status(401).json({
        success: false,
        message: "Session expired or invalid token. Please log in again."
      });
    }

    // Query user from MongoDB
    const user = await User.findById(decoded.userId);
    if (!user) {
      clearAuthCookie(res);
      return res.status(401).json({
        success: false,
        message: "User account no longer exists."
      });
    }

    req.user = user;
    req.token = token;
    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Role-Based Access Control (RBAC) middleware
 * Accepts one or multiple allowed roles, e.g. requireRole("Seller", "Admin")
 */
export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required."
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Action requires ${allowedRoles.join(" or ")} privileges.`
      });
    }

    next();
  };
}
