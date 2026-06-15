const router = require("express").Router();
const { body } = require("express-validator");
const multer = require("multer");

const {
  submitComplaint,
  getMyComplaints,
  rateComplaint,
} = require("../controllers/complaintController");

const { validate } = require("../middleware/validate");
const { requireUser } = require("../middleware/auth");
const upload = require("../middleware/upload");

router.post(
  "/",
  requireUser,

  // Return upload errors as JSON responses.
  (req, res, next) => {
    upload.array("media", 5)(req, res, (err) => {
      if (err instanceof multer.MulterError || err) {
        return res.status(400).json({
          success: false,
          message: err.message,
        });
      }

      next();
    });
  },

  [
    body("title")
      .trim()
      .notEmpty()
      .withMessage("title is required")
      .isLength({ max: 255 }),

    body("address").optional({ nullable: true, checkFalsy: true }).trim(),
  ],

  validate,
  submitComplaint,
);

// Rating rules are enforced in the service layer.
router.patch(
  "/:id/rating",
  requireUser,
  [
    body("rating")
      .isInt({ min: 1, max: 5 })
      .withMessage("rating must be an integer between 1 and 5"),
  ],
  validate,
  rateComplaint,
);

router.get("/my", requireUser, getMyComplaints);

module.exports = router;
