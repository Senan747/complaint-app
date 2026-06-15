require("dotenv").config();

// Validate required environment variables at startup.
const REQUIRED_ENV = ["JWT_SECRET", "DATABASE_URL"];

const missing = REQUIRED_ENV.filter((k) => !process.env[k]);

if (missing.length) {
  console.error(
    `FATAL: Missing required environment variables: ${missing.join(", ")}`,
  );

  process.exit(1);
}

const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
const path = require("path");

const logger = require("./config/logger");
const { testConnection } = require("./config/database");
const { errorHandler, notFound } = require("./middleware/errorHandler");
const { registerJobs } = require("./jobs/autoApology");

const complaintRoutes = require("./routes/complaints");
const adminRoutes = require("./routes/admin");
const authRoutes = require("./routes/auth");

const app = express();

// Security middleware
app.use(helmet());

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    methods: ["GET", "POST", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

// Limit request body size.
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

// Global rate limiting.
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX) || 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests, please try again later",
  },
});

app.use(limiter);

// Health check endpoint.
app.get("/health", (req, res) => {
  res.json({
    success: true,
    status: "ok",
    timestamp: new Date().toISOString(),
  });
});

// Serve uploaded files.
app.use(
  "/uploads",
  (req, res, next) => {
    // Allow frontend access to uploaded files.
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    res.setHeader("X-Content-Type-Options", "nosniff");

    next();
  },
  express.static(path.join(__dirname, "../uploads"), {
    dotfiles: "deny",
  }),
);

// API routes.
app.use("/api/auth", authRoutes);
app.use("/api/complaints", complaintRoutes);
app.use("/api/admin", adminRoutes);

// Must be registered last.
app.use(notFound);
app.use(errorHandler);

const PORT = parseInt(process.env.PORT) || 5000;

const start = async () => {
  try {
    // Verify database connectivity before accepting requests.
    await testConnection();

    registerJobs();

    app.listen(PORT, () => {
      logger.info(
        `Server running on port ${PORT} (${process.env.NODE_ENV || "development"})`,
      );

      logger.info(`Health: http://localhost:${PORT}/health`);
      logger.info(`API:    http://localhost:${PORT}/api`);
    });
  } catch (err) {
    logger.error("Failed to start server", err);
    process.exit(1);
  }
};

start();

// Export app for testing.
module.exports = app;
