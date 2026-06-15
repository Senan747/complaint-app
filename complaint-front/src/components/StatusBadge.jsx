const STATUS_STYLES = {
  Open: "bg-gray-100 text-gray-700",
  In_Progress: "bg-yellow-100 text-yellow-700",
  Completed: "bg-green-100 text-green-700",
};

const STATUS_LABELS = {
  Open: "Open",
  In_Progress: "In Progress",
  Completed: "Completed",
};

const PRIORITY_STYLES = {
  Low: "bg-blue-100 text-blue-700",
  Medium: "bg-orange-100 text-orange-700",
  High: "bg-red-100 text-red-700",
};

export function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${STATUS_STYLES[status] || "bg-gray-100 text-gray-700"}`}
    >
      {STATUS_LABELS[status] || status}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${PRIORITY_STYLES[priority] || "bg-gray-100 text-gray-700"}`}
    >
      {priority}
    </span>
  );
}
