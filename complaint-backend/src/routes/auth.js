const router = require("express").Router();
const { body } = require("express-validator");
const { register, login } = require("../controllers/userController");
const { validate } = require("../middleware/validate");

router.post(
  "/register",
  [
    body("full_name")
      .trim()
      .notEmpty()
      .withMessage("full_name is required")
      .isLength({ max: 150 }),

    // Normalize email for consistent lookups.
    body("email")
      .trim()
      .isEmail()
      .withMessage("valid email is required")
      .normalizeEmail(),

    body("password")
      .isLength({ min: 6 })
      .withMessage("password must be at least 6 characters"),

    // Validate only when a phone number is provided.
    body("phone")
      .optional({ nullable: true, checkFalsy: true })
      .trim()
      .isLength({ max: 30 }),
  ],
  validate,
  register,
);

// Credential validation is handled in the service layer.
router.post(
  "/login",
  [
    body("email")
      .trim()
      .isEmail()
      .withMessage("valid email is required")
      .normalizeEmail(),

    body("password").notEmpty().withMessage("password is required"),
  ],
  validate,
  login,
);

module.exports = router;
