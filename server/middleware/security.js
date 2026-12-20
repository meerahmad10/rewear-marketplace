// Web Security Middleware: NoSQL Injection Defense & XSS Sanitization

/**
 * Recursively strips keys starting with '$' or containing '.'
 * to prevent MongoDB NoSQL query injection (e.g. { $gt: "" }, { $ne: null })
 */
export function sanitizeObject(obj) {
  if (!obj || typeof obj !== "object") {
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map(item => sanitizeObject(item));
  }

  const clean = {};
  for (const [key, value] of Object.entries(obj)) {
    // Drop keys starting with '$' or containing '.' (MongoDB operators & path navigation)
    if (key.startsWith("$") || key.includes(".")) {
      console.warn(`[Security Alert] Blocked suspicious NoSQL operator key: "${key}"`);
      continue;
    }

    if (value && typeof value === "object") {
      clean[key] = sanitizeObject(value);
    } else {
      clean[key] = value;
    }
  }

  return clean;
}

/**
 * Express middleware to sanitize req.body, req.query, and req.params
 * against NoSQL injection attacks.
 */
export function noSqlSanitize(req, res, next) {
  if (req.body) {
    req.body = sanitizeObject(req.body);
  }
  if (req.query) {
    req.query = sanitizeObject(req.query);
  }
  if (req.params) {
    req.params = sanitizeObject(req.params);
  }
  next();
}

/**
 * Basic HTML escaping to neutralize Cross-Site Scripting (XSS) in user inputs
 */
export function escapeHtml(str) {
  if (typeof str !== "string") return str;
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;")
    .replace(/\//g, "&#x2F;");
}

/**
 * Recursively sanitizes string inputs in request body to prevent XSS payloads
 */
export function xssSanitize(req, res, next) {
  if (req.body && typeof req.body === "object") {
    sanitizeStrings(req.body);
  }
  next();
}

function sanitizeStrings(obj) {
  for (const key of Object.keys(obj)) {
    if (typeof obj[key] === "string") {
      // Exclude password and imageUrl from entity replacement, but trim
      if (key === "password" || key === "imageUrl") {
        obj[key] = obj[key].trim();
      } else {
        // Strip out dangerous <script> tags or escape brackets
        obj[key] = obj[key]
          .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
          .trim();
      }
    } else if (obj[key] && typeof obj[key] === "object") {
      sanitizeStrings(obj[key]);
    }
  }
}
