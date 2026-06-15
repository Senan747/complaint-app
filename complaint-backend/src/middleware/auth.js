const jwt = require("jsonwebtoken");
const { prisma } = require("../config/database");
const logger = require("../config/logger");

// Agents and users use different authentication flows
const requireAgent = async (req, res, next) => {
  const authHeader = req.headers["authorization"];

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message:
        "Authentication required. Provide Authorization: Bearer <token> header.",
    });
  }

  const token = authHeader.slice(7);

  let payload;

  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    const message =
      err.name === "TokenExpiredError" ? "Token expired" : "Invalid token";

    return res.status(401).json({ success: false, message });
  }

  try {
    const agent = await prisma.agent.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        agentCode: true,
        fullName: true,
        email: true,
        isActive: true,
        isAdmin: true,
      },
    });

    // Enforce account status changes immediately
    if (!agent) {
      return res
        .status(401)
        .json({ success: false, message: "Agent not found" });
    }

    if (!agent.isActive) {
      return res
        .status(403)
        .json({ success: false, message: "Agent account is inactive" });
    }

    req.agent = agent;
    next();
  } catch (err) {
    logger.error("requireAgent middleware error", err);
    next(err);
  }
};

const requireUser = async (req, res, next) => {
  const authHeader = req.headers["authorization"];

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message:
        "Authentication required. Provide Authorization: Bearer <token> header.",
    });
  }

  const token = authHeader.slice(7);

  let payload;

  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    const message =
      err.name === "TokenExpiredError" ? "Token expired" : "Invalid token";

    return res.status(401).json({ success: false, message });
  }

  // Prevent agent tokens from accessing user endpoints
  if (payload.type !== "user") {
    return res
      .status(403)
      .json({ success: false, message: "Invalid token type" });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
      },
    });

    if (!user) {
      return res
        .status(401)
        .json({ success: false, message: "User not found" });
    }

    req.user = user;
    next();
  } catch (err) {
    logger.error("requireUser middleware error", err);
    next(err);
  }
};

// requiireAgent must run first
const requireAdmin = (req, res, next) => {
  if (!req.agent?.isAdmin) {
    return res
      .status(403)
      .json({ success: false, message: "Admin access required" });
  }

  next();
};

// requireAgent must run first
const requireNonAdmin = (req, res, next) => {
  // Only non-admin agents can perform this action
  if (req.agent?.isAdmin) {
    return res
      .status(403)
      .json({ success: false, message: "Only agents can perform this action" });
  }

  next();
};

module.exports = {
  requireAgent,
  requireUser,
  requireAdmin,
  requireNonAdmin,
};
