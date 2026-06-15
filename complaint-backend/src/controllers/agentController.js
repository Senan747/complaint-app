const asyncHandler = require("../utils/asyncHandler");
const agentService = require("../services/agentService");

// Keep the service layer independent of Express
const login = asyncHandler(async (req, res) => {
  const data = await agentService.login(req.body.email, req.body.password);
  res.json({ success: true, message: "Login successful", data });
});

const listAgents = asyncHandler(async (req, res) => {
  const agents = await agentService.listAll();
  res.json({ success: true, data: agents });
});

const createAgent = asyncHandler(async (req, res) => {
  const agent = await agentService.create(req.body);
  res
    .status(201)
    .json({ success: true, message: "Agent created", data: agent });
});

const updateAgent = asyncHandler(async (req, res) => {
  // Ensure invalid ids are rejected
  const agent = await agentService.update(Number(req.params.id), req.body);

  res.json({ success: true, message: "Agent updated", data: agent });
});

const deleteAgent = asyncHandler(async (req, res) => {
  await agentService.remove(Number(req.params.id));

  // Keep response format consistent
  res.json({ success: true, message: "Agent deleted" });
});

module.exports = {
  login,
  listAgents,
  createAgent,
  updateAgent,
  deleteAgent,
};
