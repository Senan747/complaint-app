const router = require("express").Router();
const {
  listAgents,
  createAgent,
  updateAgent,
  deleteAgent,
} = require("../../controllers/agentController");
const { requireAdmin } = require("../../middleware/auth");
const { validate } = require("../../middleware/validate");
const v = require("./validators");

// Listing agents is unrestricted within the agent context — agents need to see
// each other's codes for assignment workflows
router.get("/", listAgents);
// All mutations are admin-only — regular agents cannot create, modify, or remove peers

router.post("/", requireAdmin, v.createAgent, validate, createAgent);
router.patch(
  "/:id",
  requireAdmin,
  [...v.idParam, ...v.updateAgent],
  validate,
  updateAgent,
);

// Hard delete — agents have no soft-delete because they are not user-facing data
router.delete("/:id", requireAdmin, v.idParam, validate, deleteAgent);

module.exports = router;
