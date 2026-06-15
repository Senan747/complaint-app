import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { getAdminComplaints, deleteComplaint } from "../../api/complaints";
import { useAuth } from "../../context/AuthContext";
import { StatusBadge, PriorityBadge } from "../../components/StatusBadge";
import Pagination from "../../components/Pagination";
import Spinner from "../../components/Spinner";
import AdminLayout from "../../components/AdminLayout";

// Stable reference for both init and reset
const EMPTY_FILTERS = {
  email: "",
  title: "",
  fullName: "",
  phone: "",
  status: "",
  priority: "",
};

export default function AdminComplaints() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { agent } = useAuth();
  const isAdmin = agent?.isAdmin;
  const [page, setPage] = useState(1);
  // Live input vs applied query — prevents fetch on every keystroke
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(EMPTY_FILTERS);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { data, isPending, isError } = useQuery({
    queryKey: ["adminComplaints", appliedFilters, page],
    queryFn: () =>
      getAdminComplaints({ ...appliedFilters, page, limit: 10 }).then(
        (r) => r.data,
      ),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteComplaint(id),
    onSuccess: () => {
      toast.success("Complaint deleted");
      queryClient.invalidateQueries(["adminComplaints"]);
      setDeleteTarget(null);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || "Failed to delete");
      setDeleteTarget(null);
    },
  });

  const handleFilterChange = (key, value) => {
    setFilters((f) => ({ ...f, [key]: value }));
  };

  const applyFilters = (e) => {
    e.preventDefault();
    // Reset to page 1 to avoid empty page after filter change
    setPage(1);
    setAppliedFilters(filters);
  };

  const clearFilters = () => {
    setFilters(EMPTY_FILTERS);
    setAppliedFilters(EMPTY_FILTERS);
    setPage(1);
  };

  const complaints = data?.data || [];
  const totalPages = data?.pagination?.totalPages || 1;

  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">All Complaints</h1>
        <p className="text-sm text-gray-500 mt-1">
          {data?.pagination?.total ?? "..."} total complaints
        </p>
      </div>

      {/* Filter bar */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 mb-6 shadow-sm">
        <form
          onSubmit={applyFilters}
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3"
        >
          <input
            value={filters.email}
            onChange={(e) => handleFilterChange("email", e.target.value)}
            placeholder="Email"
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <input
            value={filters.title}
            onChange={(e) => handleFilterChange("title", e.target.value)}
            placeholder="Title"
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <input
            value={filters.fullName}
            onChange={(e) => handleFilterChange("fullName", e.target.value)}
            placeholder="Full Name"
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <input
            value={filters.phone}
            onChange={(e) => handleFilterChange("phone", e.target.value)}
            placeholder="Phone"
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <select
            value={filters.status}
            onChange={(e) => handleFilterChange("status", e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Statuses</option>
            <option value="Open">Open</option>
            <option value="In_Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>
          <select
            value={filters.priority}
            onChange={(e) => handleFilterChange("priority", e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Priorities</option>
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
          </select>
          <div className="col-span-2 sm:col-span-3 lg:col-span-6 flex gap-2 justify-end">
            <button
              type="button"
              onClick={clearFilters}
              className="px-4 py-2 text-sm border border-gray-300 text-gray-600 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
            >
              Clear filters
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
            >
              Apply
            </button>
          </div>
        </form>
      </div>

      {/* Table */}
      {isPending ? (
        <div className="flex justify-center py-16">
          <Spinner size="lg" />
        </div>
      ) : isError ? (
        <div className="text-center py-12 text-red-500">
          Failed to load complaints.
        </div>
      ) : complaints.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          No complaints found.
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  {[
                    "ID",
                    "Title",
                    "Full Name",
                    "Email",
                    "Status",
                    "Priority",
                    "Rating",
                    "Replies",
                    "Agent",
                    "Submitted",
                    "Actions",
                  ].map((h) => (
                    <th
                      key={h}
                      className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {complaints.map((c) => {
                  // API may return id (Prisma) or _id (Mongoose)
                  const cId = c.id ?? c._id;
                  return (
                    <tr key={cId} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-xs font-mono text-gray-400 whitespace-nowrap">
                        {cId}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900 max-w-[160px]">
                        <span className="line-clamp-2">{c.title}</span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700 whitespace-nowrap">
                        {c.fullName || c.full_name}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600 whitespace-nowrap">
                        {c.email}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <StatusBadge status={c.status} />
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <PriorityBadge priority={c.priority} />
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600 text-center">
                        {c.rating ? `${c.rating} ★` : "—"}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600 text-center">
                        {c._count?.replies ?? 0}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600 whitespace-nowrap">
                        {c.inProgressAgent?.fullName || "—"}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">
                        {new Date(
                          c.createdAt || c.submittedAt,
                        ).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => navigate(`/admin/complaints/${cId}`)}
                            className="text-xs text-blue-600 hover:text-blue-700 font-medium cursor-pointer"
                          >
                            View
                          </button>
                          {/* Delete is admin-only */}
                          {isAdmin && (
                            <button
                              onClick={() => setDeleteTarget(c)}
                              className="text-xs text-red-500 hover:text-red-600 font-medium cursor-pointer"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="px-4 py-3 border-t border-gray-200">
            <Pagination
              page={page}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          </div>
        </div>
      )}

      {/* Delete confirm modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-xl border border-gray-200 shadow-xl p-6 max-w-sm w-full">
            <h3 className="font-semibold text-gray-900 mb-2">
              Delete Complaint?
            </h3>
            <p className="text-sm text-gray-500 mb-6">
              Are you sure you want to delete{" "}
              <span className="font-medium">"{deleteTarget.title}"</span>? This
              action cannot be undone.
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() =>
                  deleteMutation.mutate(deleteTarget.id ?? deleteTarget._id)
                }
                disabled={deleteMutation.isPending}
                className="px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-60 flex items-center gap-2 transition-colors cursor-pointer"
              >
                {deleteMutation.isPending && <Spinner size="sm" />}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
