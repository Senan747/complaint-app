const { body, query, param } = require("express-validator");

const login = [
  body("email").trim().isEmail().withMessage("valid email required"),
  body("password").notEmpty().withMessage("password required"),
];

// checkFalsy: true treats empty strings the same as missing — prevents the service
// from filtering on blank query params that would return no results
const listComplaints = [
  query("email").optional({ checkFalsy: true }).trim(),
  query("title").optional({ checkFalsy: true }).trim(),
  query("fullName").optional({ checkFalsy: true }).trim(),
  query("phone").optional({ checkFalsy: true }).trim(),
  query("status")
    .optional({ checkFalsy: true })
    .isIn(["Open", "In_Progress", "Completed"])
    .withMessage("invalid status"),
  query("priority")
    .optional({ checkFalsy: true })
    .isIn(["Low", "Medium", "High"])
    .withMessage("invalid priority"),
  query("page")
    .optional({ checkFalsy: true })
    .isInt({ min: 1 })
    .withMessage("page must be a positive integer"),
  // limit is capped at 100 here to match the service-layer cap — keeps the two in sync
  query("limit")
    .optional({ checkFalsy: true })
    .isInt({ min: 1, max: 100 })
    .withMessage("limit must be between 1 and 100"),
];

const createAgent = [
  body("agentCode").trim().notEmpty().withMessage("agentCode is required"),
  body("fullName").trim().notEmpty().withMessage("fullName is required"),
  body("email").trim().isEmail().withMessage("valid email required"),
  body("password")
    .isLength({ min: 6 })
    .withMessage("password must be at least 6 characters"),
  body("isAdmin").optional().isBoolean().withMessage("isAdmin must be boolean"),
];

const updateAgent = [
  body("fullName")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("fullName cannot be empty"),
  body("email").optional().trim().isEmail().withMessage("valid email required"),
  body("isActive")
    .optional()
    .isBoolean()
    .withMessage("isActive must be boolean"),
  body("isAdmin").optional().isBoolean().withMessage("isAdmin must be boolean"),
];

const updateStatus = [
  body("status").notEmpty().withMessage("status is required"),
];
const updatePriority = [
  body("priority").notEmpty().withMessage("priority is required"),
];
const updateFeedback = [
  body("resolution_feedback")
    .trim()
    .notEmpty()
    .withMessage("resolution_feedback is required"),
];
const addReply = [
  body("message").trim().notEmpty().withMessage("message is required"),
];

// Validate the id param as an integer early so controllers can safely call parseInt()
// without checking for NaN or negative values
const idParam = [
  param("id").isInt({ min: 1 }).withMessage("id must be a positive integer"),
];

module.exports = {
  login,
  listComplaints,
  createAgent,
  updateAgent,
  updateStatus,
  updatePriority,
  updateFeedback,
  addReply,
  idParam,
};
