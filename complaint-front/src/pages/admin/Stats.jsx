import { useQuery } from "@tanstack/react-query";
import { getStats } from "../../api/complaints";
import Spinner from "../../components/Spinner";
import AdminLayout from "../../components/AdminLayout";

const STATUS_COLORS = {
  Open: "bg-gray-200 text-gray-700",
  In_Progress: "bg-yellow-400 text-yellow-900",
  Completed: "bg-green-500 text-white",
};

const STATUS_LABELS = {
  Open: "Open",
  In_Progress: "In Progress",
  Completed: "Completed",
};

const PRIORITY_COLORS = {
  Low: "bg-blue-400",
  Medium: "bg-orange-400",
  High: "bg-red-500",
};

function StatCard({ label, value, color }) {
  return (
    <div className={`rounded-xl p-5 ${color}`}>
      <p className="text-sm font-medium opacity-80">{label}</p>
      <p className="text-3xl font-bold mt-1">{value}</p>
    </div>
  );
}

export default function Stats() {
  const {
    data: stats,
    isPending,
    isError,
  } = useQuery({
    queryKey: ["stats"],
    queryFn: () => getStats().then((r) => r.data.data),
  });

  if (isPending)
    return (
      <AdminLayout>
        <div className="flex justify-center py-20">
          <Spinner size="lg" />
        </div>
      </AdminLayout>
    );

  if (isError || !stats)
    return (
      <AdminLayout>
        <div className="text-center py-20 text-red-500">
          Failed to load statistics.
        </div>
      </AdminLayout>
    );

  const byStatus = stats.byStatus || [];
  const byPriority = stats.byPriority || [];
  const topTopics = stats.topTopics || [];

  // Works for both byStatus and byPriority — same API shape
  const getCount = (arr, key) =>
    arr.find((i) => i.status === key || i.priority === key)?.count || 0;

  // Seed with 1 to avoid divide-by-zero when no priority entries exist
  const maxPriorityCount = Math.max(...byPriority.map((p) => p.count), 1);

  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Statistics</h1>
      </div>

      {/* Status cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <StatCard
          label="Open"
          value={getCount(byStatus, "Open")}
          color="bg-gray-100 text-gray-800"
        />
        <StatCard
          label="In Progress"
          value={getCount(byStatus, "In_Progress")}
          color="bg-yellow-50 text-yellow-800"
        />
        <StatCard
          label="Completed"
          value={getCount(byStatus, "Completed")}
          color="bg-green-50 text-green-800"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Priority bar chart */}
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-5">
          <h2 className="font-semibold text-gray-900 mb-4">
            Complaints by Priority
          </h2>
          <div className="space-y-3">
            {byPriority.map((p) => (
              <div key={p.priority}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium text-gray-700">
                    {p.priority}
                  </span>
                  <span className="text-sm text-gray-500">{p.count}</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-3">
                  <div
                    className={`h-3 rounded-full transition-all ${PRIORITY_COLORS[p.priority] || "bg-gray-400"}`}
                    style={{ width: `${(p.count / maxPriorityCount) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Metrics */}
        <div className="space-y-4">
          <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-5">
            <h2 className="font-semibold text-gray-900 mb-2">Average Rating</h2>
            <div className="flex items-end gap-2">
              <span className="text-4xl font-bold text-yellow-500">
                {stats.rating?.avgRating != null
                  ? Number(stats.rating.avgRating).toFixed(1)
                  : "—"}
              </span>
              <span className="text-gray-400 mb-1">/ 5</span>
            </div>
            {stats.rating?.ratedCount != null && (
              <p className="text-sm text-gray-400 mt-1">
                Based on {stats.rating.ratedCount} ratings
              </p>
            )}
          </div>

          <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-5">
            <h2 className="font-semibold text-gray-900 mb-2">
              Average Response Time
            </h2>
            <div className="flex items-end gap-2">
              <span className="text-4xl font-bold text-blue-600">
                {stats.responseTime?.avgHours != null
                  ? Number(stats.responseTime.avgHours).toFixed(1)
                  : "—"}
              </span>
              <span className="text-gray-400 mb-1">hours</span>
            </div>
            {stats.responseTime?.resolvedCount != null && (
              <p className="text-sm text-gray-400 mt-1">
                Based on {stats.responseTime.resolvedCount} resolved complaints
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Top Topics */}
      {topTopics.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-5">
          <h2 className="font-semibold text-gray-900 mb-4">Top Topics</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-2 pr-4 text-xs text-gray-500 font-semibold uppercase tracking-wide">
                    #
                  </th>
                  <th className="text-left py-2 pr-4 text-xs text-gray-500 font-semibold uppercase tracking-wide">
                    Topic
                  </th>
                  <th className="text-left py-2 text-xs text-gray-500 font-semibold uppercase tracking-wide">
                    Count
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {/* Cap at 10 — quick glance, not exhaustive */}
                {topTopics.slice(0, 10).map((t, i) => (
                  <tr key={t.title || i}>
                    <td className="py-2.5 pr-4 text-gray-400 font-medium">
                      {i + 1}
                    </td>
                    <td className="py-2.5 pr-4 text-gray-800">{t.title}</td>
                    <td className="py-2.5 font-semibold text-blue-600">
                      {t.count}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
