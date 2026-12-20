export function notFoundHandler(req, res, next) {
  res.status(404).json({
    success: false,
    message: `Resource not found on endpoint ${req.method} ${req.originalUrl}`
  });
}

export function errorHandler(err, req, res, next) {
  console.error(`[Error] ${req.method} ${req.originalUrl}:`, err);

  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    message: err.message || "Internal server error occurred.",
    errors: err.errors || undefined
  });
}
