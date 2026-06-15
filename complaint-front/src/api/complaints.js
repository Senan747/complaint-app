import api from "./axios";

// Field name must match multer config ("media").
export const submitComplaint = (data, files = []) => {
  const form = new FormData();

  // Avoid sending empty values to backend validation.
  Object.entries(data).forEach(([k, v]) => {
    if (v != null && v !== "") form.append(k, v);
  });

  files.forEach((f) => form.append("media", f));

  return api.post("/complaints", form);
};

export const getMyComplaints = ({ page, limit } = {}) =>
  api.get("/complaints/my", { params: { page, limit } });

export const getAdminComplaints = (params) =>
  api.get("/admin/complaints", { params });

export const getAdminComplaintById = (id) => api.get(`/admin/complaints/${id}`);

export const deleteComplaint = (id) => api.delete(`/admin/complaints/${id}`);

export const updateStatus = (id, status) =>
  api.patch(`/admin/complaints/${id}/status`, { status });

export const updatePriority = (id, priority) =>
  api.patch(`/admin/complaints/${id}/priority`, { priority });

export const updateFeedback = (id, resolution_feedback) =>
  api.patch(`/admin/complaints/${id}/feedback`, { resolution_feedback });

export const addReply = (id, message) =>
  api.post(`/admin/complaints/${id}/replies`, { message });

export const getStats = () => api.get("/admin/stats");

// Customer rating endpoint (handled via interceptor auth logic).
export const rateComplaint = (id, rating) =>
  api.patch(`/complaints/${id}/rating`, { rating });

export const adminLogin = (data) => api.post("/admin/agents/login", data);

export const getAgents = () => api.get("/admin/agents");

export const createAgent = (data) => api.post("/admin/agents", data);

// Partial update (only changed fields are sent).
export const updateAgent = (id, data) => api.patch(`/admin/agents/${id}`, data);

export const deleteAgent = (id) => api.delete(`/admin/agents/${id}`);
