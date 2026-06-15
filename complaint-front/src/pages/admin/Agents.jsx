import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import {
  getAgents,
  createAgent,
  updateAgent,
  deleteAgent,
} from "../../api/complaints";
import { useAuth } from "../../context/AuthContext";
import AdminLayout from "../../components/AdminLayout";
import Spinner from "../../components/Spinner";

const createSchema = z.object({
  agentCode: z.string().min(1, "Agent code is required"),
  fullName: z.string().min(1, "Full name is required"),
  email: z.string().email("Enter a valid email"),
  password: z.string().min(6, "Min 6 characters"),
  isAdmin: z.boolean().optional(),
});

// Empty strings omitted from PATCH so unchanged fields aren't overwritten
const editSchema = z.object({
  fullName: z
    .string()
    .min(1, "Full name is required")
    .optional()
    .or(z.literal("")),
  email: z.string().email("Enter a valid email").optional().or(z.literal("")),
  isActive: z.boolean().optional(),
  isAdmin: z.boolean().optional(),
});

function CreateModal({ onClose }) {
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(createSchema),
    defaultValues: { isAdmin: false },
  });

  const mutation = useMutation({
    mutationFn: createAgent,
    onSuccess: () => {
      toast.success("Agent created");
      queryClient.invalidateQueries(["agents"]);
      onClose();
    },
    onError: (err) => {
      setServerError(err.response?.data?.message || "Failed to create agent");
    },
  });

  const onSubmit = (data) => {
    setServerError("");
    mutation.mutate(data);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-xl border border-gray-200 shadow-xl p-6 max-w-sm w-full">
        <h3 className="font-semibold text-gray-900 mb-4">Create Agent</h3>

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="space-y-3"
        >
          {serverError && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 rounded-lg">
              {serverError}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Agent Code
            </label>
            <input
              {...register("agentCode")}
              placeholder="AGT-003"
              className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.agentCode ? "border-red-400" : "border-gray-300"}`}
            />
            {errors.agentCode && (
              <p className="mt-1 text-xs text-red-500">
                {errors.agentCode.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Full Name
            </label>
            <input
              {...register("fullName")}
              placeholder="Ali Həsənov"
              className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.fullName ? "border-red-400" : "border-gray-300"}`}
            />
            {errors.fullName && (
              <p className="mt-1 text-xs text-red-500">
                {errors.fullName.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              {...register("email")}
              type="email"
              placeholder="example@complaint.dev"
              className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.email ? "border-red-400" : "border-gray-300"}`}
            />
            {errors.email && (
              <p className="mt-1 text-xs text-red-500">
                {errors.email.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Password
            </label>
            <input
              {...register("password")}
              type="password"
              placeholder="Min 6 characters"
              className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.password ? "border-red-400" : "border-gray-300"}`}
            />
            {errors.password && (
              <p className="mt-1 text-xs text-red-500">
                {errors.password.message}
              </p>
            )}
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              {...register("isAdmin")}
              type="checkbox"
              className="rounded"
            />
            <span className="text-sm text-gray-700">Admin privileges</span>
          </label>

          <div className="flex gap-3 justify-end pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || mutation.isPending}
              className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-60 flex items-center gap-1 transition-colors"
            >
              {mutation.isPending && <Spinner size="sm" />}
              Create
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function EditModal({ agent, onClose }) {
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(editSchema),
    defaultValues: {
      fullName: agent.fullName || "",
      email: agent.email || "",
      isActive: agent.isActive !== false,
      isAdmin: agent.isAdmin || false,
    },
  });

  const mutation = useMutation({
    mutationFn: (data) => updateAgent(agent.id ?? agent._id, data),
    onSuccess: () => {
      toast.success("Agent updated");
      queryClient.invalidateQueries(["agents"]);
      onClose();
    },
    onError: (err) => {
      setServerError(err.response?.data?.message || "Failed to update agent");
    },
  });

  const onSubmit = (data) => {
    setServerError("");
    const payload = {};
    // Skip empty strings — backend rejects them even if zod passes
    if (data.fullName) payload.fullName = data.fullName;
    if (data.email) payload.email = data.email;
    // Booleans always included — unchecking is intentional
    payload.isActive = data.isActive;
    payload.isAdmin = data.isAdmin;
    mutation.mutate(payload);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-xl border border-gray-200 shadow-xl p-6 max-w-sm w-full">
        <h3 className="font-semibold text-gray-900 mb-4">Edit Agent</h3>

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="space-y-3"
        >
          {serverError && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 rounded-lg">
              {serverError}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Full Name
            </label>
            <input
              {...register("fullName")}
              className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.fullName ? "border-red-400" : "border-gray-300"}`}
            />
            {errors.fullName && (
              <p className="mt-1 text-xs text-red-500">
                {errors.fullName.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              {...register("email")}
              type="email"
              className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.email ? "border-red-400" : "border-gray-300"}`}
            />
            {errors.email && (
              <p className="mt-1 text-xs text-red-500">
                {errors.email.message}
              </p>
            )}
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              {...register("isActive")}
              type="checkbox"
              className="rounded"
            />
            <span className="text-sm text-gray-700">Active</span>
          </label>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              {...register("isAdmin")}
              type="checkbox"
              className="rounded"
            />
            <span className="text-sm text-gray-700">Admin privileges</span>
          </label>

          <div className="flex gap-3 justify-end pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || mutation.isPending}
              className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-60 flex items-center gap-1 transition-colors"
            >
              {mutation.isPending && <Spinner size="sm" />}
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Agents() {
  const { agent: currentAgent } = useAuth();
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { data, isPending, isError } = useQuery({
    queryKey: ["agents"],
    queryFn: () => getAgents().then((r) => r.data.data),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteAgent(id),
    onSuccess: () => {
      toast.success("Agent deleted");
      queryClient.invalidateQueries(["agents"]);
      setDeleteTarget(null);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || "Failed to delete");
      setDeleteTarget(null);
    },
  });

  const isAdmin = currentAgent?.isAdmin;

  const agents = data || [];

  return (
    <AdminLayout>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Agents</h1>
          <p className="text-sm text-gray-500 mt-1">{agents.length} agent(s)</p>
        </div>
        {isAdmin && (
          <button
            onClick={() => setShowCreate(true)}
            className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
          >
            + New Agent
          </button>
        )}
      </div>

      {isPending ? (
        <div className="flex justify-center py-16">
          <Spinner size="lg" />
        </div>
      ) : isError ? (
        <div className="text-center py-12 text-red-500">
          Failed to load agents.
        </div>
      ) : agents.length === 0 ? (
        <div className="text-center py-12 text-gray-500">No agents found.</div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  {[
                    "Code",
                    "Full Name",
                    "Email",
                    "Role",
                    "Status",
                    // Omit for non-admins to avoid empty column
                    ...(isAdmin ? ["Actions"] : []),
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
                {agents.map((a) => {
                  const aId = a.id ?? a._id;
                  return (
                    <tr key={aId} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-xs font-mono text-gray-500 whitespace-nowrap">
                        {a.agentCode}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900 whitespace-nowrap">
                        {a.fullName}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600 whitespace-nowrap">
                        {a.email}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {a.isAdmin ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-700">
                            Admin
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-600">
                            Agent
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {/* undefined treated as active */}
                        {a.isActive !== false ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-700">
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-600">
                            Inactive
                          </span>
                        )}
                      </td>
                      {isAdmin && (
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => setEditTarget(a)}
                              className="text-xs text-blue-600 hover:text-blue-700 font-medium"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => setDeleteTarget(a)}
                              className="text-xs text-red-500 hover:text-red-600 font-medium"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showCreate && <CreateModal onClose={() => setShowCreate(false)} />}
      {editTarget && (
        <EditModal agent={editTarget} onClose={() => setEditTarget(null)} />
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-xl border border-gray-200 shadow-xl p-6 max-w-sm w-full">
            <h3 className="font-semibold text-gray-900 mb-2">Delete Agent?</h3>
            <p className="text-sm text-gray-500 mb-6">
              Are you sure you want to delete{" "}
              <span className="font-medium">"{deleteTarget.fullName}"</span>?
              This action cannot be undone.
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() =>
                  deleteMutation.mutate(deleteTarget.id ?? deleteTarget._id)
                }
                disabled={deleteMutation.isPending}
                className="px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-60 flex items-center gap-2 transition-colors"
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
