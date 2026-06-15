const router = require("express").Router();
const { login } = require("../../controllers/agentController");
const { getStats } = require("../../controllers/complaintController");
const { requireAgent } = require("../../middleware/auth");
const { validate } = require("../../middleware/validate");
const v = require("./validators");

// Public — no auth needed
router.post("/agents/login", v.login, validate, login);

// requireAgent is applied at the router level so every sub-route inherits it
// without having to list it individually
router.use(requireAgent);

router.use("/agents", require("./agents"));
router.use("/complaints", require("./complaints"));

// Stats are available to any authenticated agent, not just admins — used on the shared dashboard
router.get("/stats", getStats);

module.exports = router;
