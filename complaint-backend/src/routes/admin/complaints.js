const router = require("express").Router();
const {
  getAllComplaints,
  getComplaintById,
  updateStatus,
  updatePriority,
  updateFeedback,
  addReply,
  deleteComplaint,
} = require("../../controllers/complaintController");
const { requireAdmin } = require("../../middleware/auth");
const { validate } = require("../../middleware/validate");
const v = require("./validators");

// Both list and detail are open to all authenticated agents — read access is not admin-only.
router.get("/", v.listComplaints, validate, getAllComplaints);
router.get("/:id", v.idParam, validate, getComplaintById);

// Spread validator arrays so idParam and body validators are applied together
// as a single middleware chain without nesting
router.patch(
  "/:id/status",
  [...v.idParam, ...v.updateStatus],
  validate,
  updateStatus,
);

router.patch(
  "/:id/priority",
  [...v.idParam, ...v.updatePriority],
  validate,
  updatePriority,
);

router.patch(
  "/:id/feedback",
  [...v.idParam, ...v.updateFeedback],
  validate,
  updateFeedback,
);

router.post("/:id/replies", [...v.idParam, ...v.addReply], validate, addReply);

// Delete is the only complaint mutation that requires an admin — destructive actions
// should not be accessible to regular agents
router.delete("/:id", v.idParam, validate, requireAdmin, deleteComplaint);

module.exports = router;
