const logger = require("../config/logger");

// Central error handler — must be registered LAST in Express
const errorHandler = (err, req, res, next) => {
  // Default to 500
  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal Server Error";

  // PostgreSQL unique violation
  if (err.code === "23505") {
    statusCode = 409;
    message = "A record with that value already exists";
  }

  // PostgreSQL foreign key violation
  if (err.code === "23503") {
    statusCode = 400;
    message = "Referenced resource does not exist";
  }

  // PostgreSQL not null / check violations
  if (err.code === "23502" || err.code === "23514") {
    statusCode = 400;
    message = "Invalid data provided";
  }

  // Only log a full stack trace for 500s — client errors are noisy and don't need investigation.
  if (statusCode === 500) {
    logger.error(
      `Unhandled error on ${req.method} ${req.originalUrl}: ${err.stack}`,
    );
  } else {
    logger.warn(
      `${statusCode} — ${message} (${req.method} ${req.originalUrl})`,
    );
  }

  // Stack trace is only included in development — never expose internals to clients in production.
  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });
};

// 404 handler — register before errorHandler
const notFound = (req, res, next) => {
  const err = new Error(`Route not found: ${req.originalUrl}`);
  err.statusCode = 404;
  // Forward to errorHandler so 404s go through the same logging and response shape.
  next(err);
};

module.exports = { errorHandler, notFound };
