import { useState, useRef, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  getAdminComplaintById,
  updateStatus,
  updatePriority,
  updateFeedback,
  addReply,
} from "../../api/complaints";
import { StatusBadge, PriorityBadge } from "../../components/StatusBadge";
import Spinner from "../../components/Spinner";
import AdminLayout from "../../components/AdminLayout";

function Field({ label, value }) {
  if (!value) return null;
  return (
    <div>
      <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide">
        {label}
      </dt>
      <dd className="mt-0.5 text-sm text-gray-900">{value}</dd>
    </div>
  );
}

export default function ComplaintDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const repliesEndRef = useRef(null);

  const [selectedStatus, setSelectedStatus] = useState("");
  const [selectedPriority, setSelectedPriority] = useState("");
  const [feedbackText, setFeedbackText] = useState("");
  const [replyText, setReplyText] = useState("");

  const { data, isPending, isError } = useQuery({
    queryKey: ["complaint", id],
    queryFn: () => getAdminComplaintById(id).then((r) => r.data.data),
  });

  // Reset dropdowns on data refresh to prevent stale no-op PATCH
  useEffect(() => {
    if (data) {
      setSelectedStatus("");
      setSelectedPriority("");
      setFeedbackText(data.resolutionFeedback || "");
    }
  }, [data]);

  // Scroll to latest reply when count changes
  useEffect(() => {
    repliesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [data?.replies?.length]);

  // Shared invalidation helper for all mutations
  const invalidate = () => queryClient.invalidateQueries(["complaint", id]);

  const statusMutation = useMutation({
    mutationFn: () => updateStatus(id, selectedStatus),
    onSuccess: () => {
      toast.success("Status updated");
      invalidate();
    },
    onError: (e) => toast.error(e.response?.data?.message || "Failed"),
  });

  const priorityMutation = useMutation({
    mutationFn: () => updatePriority(id, selectedPriority),
    onSuccess: () => {
      toast.success("Priority updated");
      invalidate();
    },
    onError: (e) => toast.error(e.response?.data?.message || "Failed"),
  });

  const feedbackMutation = useMutation({
    mutationFn: () => updateFeedback(id, feedbackText),
    onSuccess: () => {
      toast.success("Feedback saved");
      invalidate();
    },
    onError: (e) => toast.error(e.response?.data?.message || "Failed"),
  });

  const replyMutation = useMutation({
    mutationFn: () => addReply(id, replyText),
    onSuccess: () => {
      toast.success("Reply sent");
      setReplyText("");
      invalidate();
    },
    onError: (e) => toast.error(e.response?.data?.message || "Failed"),
  });

  if (isPending)
    return (
      <AdminLayout>
        <div className="flex justify-center py-20">
          <Spinner size="lg" />
        </div>
      </AdminLayout>
    );

  if (isError || !data)
    return (
      <AdminLayout>
        <div className="text-center py-20">
          <p className="text-red-500 mb-4">Failed to load complaint.</p>
          <button
            onClick={() => navigate(-1)}
            className="text-blue-600 hover:underline text-sm"
          >
            Go back
          </button>
        </div>
      </AdminLayout>
    );

  const c = data;

  return (
    <AdminLayout>
      <div className="mb-4 flex items-center gap-2">
        <button
          onClick={() => navigate("/admin/complaints")}
          className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1"
        >
          ← Back
        </button>
        <span className="text-gray-300">/</span>
        <span className="text-sm text-gray-700 truncate max-w-xs">
          {c.title}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* LEFT PANEL */}
        <div className="space-y-5">
          {/* Info card */}
          <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-5">
            <h2 className="font-semibold text-gray-900 mb-4">Complaint Info</h2>
            <dl className="space-y-3">
              <Field label="Title" value={c.title} />
              <Field label="Full Name" value={c.fullName || c.full_name} />
              <Field label="Email" value={c.email} />
              <Field label="Phone" value={c.phone} />
              <Field label="Address" value={c.address} />
              {c.rating && (
                <div>
                  <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                    Rating
                  </dt>
                  <dd className="mt-0.5 text-sm text-yellow-500">
                    {"★".repeat(c.rating)}
                    {"☆".repeat(5 - c.rating)}
                  </dd>
                </div>
              )}
              <Field
                label="Submitted"
                value={new Date(c.createdAt || c.submittedAt).toLocaleString()}
              />
              {c.updatedAt && (
                <Field
                  label="Updated"
                  value={new Date(c.updatedAt).toLocaleString()}
                />
              )}
            </dl>
          </div>

          {/* Attachments */}
          {c.media?.length > 0 && (
            <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-5">
              <h3 className="font-semibold text-gray-900 mb-3">Attachments</h3>
              <div className="flex flex-wrap gap-2">
                {c.media.map((m) =>
                  m.mimeType.startsWith("image/") ? (
                    <a
                      key={m.id}
                      href={`http://localhost:5001/uploads/${m.filename}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <img
                        src={`http://localhost:5001/uploads/${m.filename}`}
                        alt={m.originalName}
                        className="h-24 w-24 object-cover rounded-lg border border-gray-200 hover:opacity-80 transition"
                      />
                    </a>
                  ) : (
                    <a
                      key={m.id}
                      href={`http://localhost:5001/uploads/${m.filename}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1.5 text-sm text-blue-600 hover:underline bg-gray-50 border border-gray-200 rounded px-3 py-2"
                    >
                      <svg
                        className="w-4 h-4 flex-shrink-0"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                        />
                      </svg>
                      {m.originalName}
                    </a>
                  ),
                )}
              </div>
            </div>
          )}

          {/* Status */}
          <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-5">
            <h3 className="font-semibold text-gray-900 mb-3">Status</h3>
            <div className="flex items-center gap-2 mb-3">
              <span className="text-sm text-gray-600">Current:</span>
              <StatusBadge status={c.status} />
              {c.status === "In_Progress" && c.inProgressAgent && (
                <span className="text-xs text-gray-400">
                  ({c.inProgressAgent.fullName})
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">-- Yeni status seçin --</option>
                <option value="Open">Open</option>
                <option value="In_Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
              <button
                onClick={() => statusMutation.mutate()}
                disabled={
                  statusMutation.isPending || !selectedStatus || selectedStatus === c.status
                }
                className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors flex items-center gap-1"
              >
                {statusMutation.isPending && <Spinner size="sm" />}
                Update
              </button>
            </div>
          </div>

          {/* Priority */}
          <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-5">
            <h3 className="font-semibold text-gray-900 mb-3">Priority</h3>
            <div className="flex items-center gap-2 mb-3">
              <span className="text-sm text-gray-600">Current:</span>
              <PriorityBadge priority={c.priority} />
            </div>
            <div className="flex gap-2">
              <select
                value={selectedPriority}
                onChange={(e) => setSelectedPriority(e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">-- Yeni prioritet seçin --</option>
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
              <button
                onClick={() => priorityMutation.mutate()}
                disabled={
                  priorityMutation.isPending || !selectedPriority || selectedPriority === c.priority
                }
                className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors flex items-center gap-1"
              >
                {priorityMutation.isPending && <Spinner size="sm" />}
                Update
              </button>
            </div>
          </div>

          {/* Resolution Feedback */}
          <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-5">
            <h3 className="font-semibold text-gray-900 mb-3">
              Resolution Feedback
            </h3>
            <textarea
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value)}
              rows={3}
              placeholder="Write resolution feedback..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
            <button
              onClick={() => feedbackMutation.mutate()}
              disabled={feedbackMutation.isPending}
              className="mt-2 px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors flex items-center gap-1"
            >
              {feedbackMutation.isPending && <Spinner size="sm" />}
              Save Feedback
            </button>
          </div>

          {/* Status Log */}
          {c.statusLog?.length > 0 && (
            <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-5">
              <h3 className="font-semibold text-gray-900 mb-3">
                Status Change Log
              </h3>
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-2 pr-4 text-xs text-gray-500 font-medium">
                        From → To
                      </th>
                      <th className="text-left py-2 pr-4 text-xs text-gray-500 font-medium">
                        Agent
                      </th>
                      <th className="text-left py-2 text-xs text-gray-500 font-medium">
                        Date
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {/* Spread to avoid mutating frozen statusLog */}
                    {[...c.statusLog]
                      .sort(
                        (a, b) => new Date(a.changedAt) - new Date(b.changedAt),
                      )
                      .map((log, i) => (
                        <tr key={i}>
                          <td className="py-2 pr-4 text-gray-700">
                            <span className="text-gray-400">
                              {log.from || "—"}
                            </span>
                            {" → "}
                            <span className="font-medium">{log.to}</span>
                          </td>
                          <td className="py-2 pr-4 text-gray-600">
                            {log.agent?.fullName || "System"}
                          </td>
                          <td className="py-2 text-gray-400 text-xs">
                            {new Date(log.changedAt).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT PANEL */}
        <div className="flex flex-col gap-5">
          {/* Reply thread */}
          {/* Inline style: Tailwind max-h-* lacks this exact value */}
          <div
            className="bg-white border border-gray-200 rounded-xl shadow-sm flex flex-col"
            style={{ maxHeight: "600px" }}
          >
            <div className="px-5 py-4 border-b border-gray-200 flex-shrink-0">
              <h2 className="font-semibold text-gray-900">
                Reply Thread{" "}
                <span className="text-sm font-normal text-gray-400">
                  ({c.replies?.length || 0})
                </span>
              </h2>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {c.replies?.length === 0 ? (
                <p className="text-sm text-gray-400 italic text-center py-4">
                  No replies yet.
                </p>
              ) : (
                c.replies.map((reply) => (
                  <div
                    key={reply._id}
                    className={`p-3 rounded-lg text-sm ${
                      reply.isAuto
                        ? "bg-yellow-50 border border-yellow-200"
                        : "bg-gray-50 border border-gray-200"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-gray-800">
                        {reply.isAuto
                          ? "System (Auto)"
                          : reply.agent?.fullName || reply.agentName || "Agent"}
                      </span>
                      <span className="text-xs text-gray-400">
                        {new Date(reply.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-gray-700 whitespace-pre-wrap">
                      {reply.message}
                    </p>
                  </div>
                ))
              )}
              <div ref={repliesEndRef} />
            </div>
          </div>

          {/* Add reply */}
          <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-5">
            <h3 className="font-semibold text-gray-900 mb-3">Add Reply</h3>
            <textarea
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              rows={4}
              placeholder="Write your reply..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
            <button
              onClick={() => {
                if (!replyText.trim()) {
                  toast.error("Reply cannot be empty");
                  return;
                }
                replyMutation.mutate();
              }}
              disabled={replyMutation.isPending || !replyText.trim()}
              className="mt-2 px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors flex items-center gap-1"
            >
              {replyMutation.isPending && <Spinner size="sm" />}
              Send Reply
            </button>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
