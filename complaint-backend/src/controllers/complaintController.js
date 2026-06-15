const asyncHandler = require("../utils/asyncHandler");
const complaintService = require("../services/complaintService");

const submitComplaint = asyncHandler(async (req, res) => {
  // req.files may be undefined if no multipart fields were sent, so default to [].
  const complaint = await complaintService.submit(
    req.body,
    req.user,
    req.files || [],
  );
  res.status(201).json({
    success: true,
    message: "Complaint submitted successfully",
    data: complaint,
  });
});

const getMyComplaints = asyncHandler(async (req, res) => {
  const { page, limit } = req.query;
  const result = await complaintService.getMyComplaints(
    req.user.email,
    page,
    limit,
  );
  res.json({ success: true, ...result });
});

const getAllComplaints = asyncHandler(async (req, res) => {
  // Destructure page/limit out of query before passing to getAll so the service
  // doesn't accidentally treat them as filter fields.
  const { page, limit, ...filters } = req.query;
  const result = await complaintService.getAll(filters, page, limit);
  res.json({ success: true, ...result });
});

const getComplaintById = asyncHandler(async (req, res) => {
  const complaint = await complaintService.getById(parseInt(req.params.id));
  res.json({ success: true, data: complaint });
});

const updateStatus = asyncHandler(async (req, res) => {
  const updated = await complaintService.updateStatus(
    parseInt(req.params.id),
    req.body.status,
    req.agent,
  );
  res.json({ success: true, message: "Status updated", data: updated });
});

const updatePriority = asyncHandler(async (req, res) => {
  const updated = await complaintService.updatePriority(
    parseInt(req.params.id),
    req.body.priority,
  );
  res.json({ success: true, message: "Priority updated", data: updated });
});

const updateFeedback = asyncHandler(async (req, res) => {
  const updated = await complaintService.updateFeedback(
    parseInt(req.params.id),
    req.body.resolution_feedback,
  );
  res.json({ success: true, message: "Feedback updated", data: updated });
});

const addReply = asyncHandler(async (req, res) => {
  const reply = await complaintService.addReply(
    parseInt(req.params.id),
    req.body.message,
    req.agent,
  );
  res.status(201).json({ success: true, message: "Reply added", data: reply });
});

const getStats = asyncHandler(async (req, res) => {
  const data = await complaintService.getStats();
  res.json({ success: true, data });
});

const deleteComplaint = asyncHandler(async (req, res) => {
  // agentCode is passed for audit logging — the service records who deleted it.
  await complaintService.softDelete(
    parseInt(req.params.id),
    req.agent.agentCode,
  );
  res.json({ success: true, message: "Complaint deleted" });
});

const rateComplaint = asyncHandler(async (req, res) => {
  const updated = await complaintService.rate(
    parseInt(req.params.id),
    req.body.rating,
    req.user,
  );
  res.json({ success: true, message: "Rating submitted", data: updated });
});

module.exports = {
  submitComplaint,
  getMyComplaints,
  rateComplaint,
  getAllComplaints,
  getComplaintById,
  updateStatus,
  updatePriority,
  updateFeedback,
  addReply,
  getStats,
  deleteComplaint,
};
