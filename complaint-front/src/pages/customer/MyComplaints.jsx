import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { getMyComplaints, rateComplaint } from "../../api/complaints";
import { useAuth } from "../../context/AuthContext";
import { StatusBadge, PriorityBadge } from "../../components/StatusBadge";
import Pagination from "../../components/Pagination";
import Spinner from "../../components/Spinner";
import StarRating from "../../components/StarRating";

function ReplyThread({ replies }) {
  if (!replies?.length) {
    return <p className="text-sm text-gray-400 italic">No replies yet.</p>;
  }
  return (
    <div className="space-y-3">
      {replies.map((reply) => (
        <div
          key={reply._id}
          className={`p-3 rounded-lg text-sm ${
            reply.isAuto
              ? "bg-yellow-50 border border-yellow-200"
              : "bg-gray-50 border border-gray-200"
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="font-medium text-gray-800">
              {reply.isAuto ? "System (Auto)" : reply.agentName || "Agent"}
            </span>
            <span className="text-xs text-gray-400">
              {new Date(reply.createdAt).toLocaleString()}
            </span>
          </div>
          <p className="text-gray-700">{reply.message}</p>
        </div>
      ))}
    </div>
  );
}

function RatingSection({ complaint, onRated }) {
  // Init from existing rating to preserve on reload
  const [selected, setSelected] = useState(complaint.rating || 0);
  // !! coerces undefined/null to false; 0 means no rating
  const [submitted, setSubmitted] = useState(!!complaint.rating);

  const mutation = useMutation({
    mutationFn: (rating) => rateComplaint(complaint._id, rating),
    onSuccess: () => {
      setSubmitted(true);
      toast.success("Thank you for your rating!");
      onRated();
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || "Failed to submit rating");
    },
  });

  if (submitted) {
    return (
      <div className="mt-4 pt-4 border-t border-gray-100">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
          Your Rating
        </p>
        <div className="flex items-center gap-2">
          <StarRating value={complaint.rating || selected} readonly />
          <span className="text-sm text-gray-500">
            Thank you for your feedback!
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-4 pt-4 border-t border-green-100 bg-green-50 -mx-4 px-4 pb-1 rounded-b-lg">
      <p className="text-xs font-semibold text-green-700 uppercase tracking-wide mb-1">
        Rate your experience
      </p>
      <p className="text-xs text-green-600 mb-3">
        Your complaint has been resolved. How would you rate our service?
      </p>
      <div className="flex items-center gap-3">
        <StarRating value={selected} onChange={setSelected} />
        <button
          onClick={() => {
            if (!selected) {
              toast.error("Please select a rating");
              return;
            }
            mutation.mutate(selected);
          }}
          disabled={mutation.isPending || !selected}
          className="px-3 py-1.5 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors flex items-center gap-1"
        >
          {mutation.isPending && <Spinner size="sm" />}
          Submit
        </button>
      </div>
    </div>
  );
}

function ComplaintCard({ complaint, onRated }) {
  const [expanded, setExpanded] = useState(false);
  const isCompleted = complaint.status === "Completed";

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden bg-white">
      <button
        onClick={() => setExpanded((v) => !v)}
        className="w-full text-left px-4 py-4 hover:bg-gray-50 transition-colors"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-medium text-gray-900 truncate">
              {complaint.title}
            </p>
            <p className="text-xs text-gray-400 mt-0.5">
              {new Date(
                complaint.createdAt || complaint.submittedAt,
              ).toLocaleDateString()}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <StatusBadge status={complaint.status} />
            {complaint.priority && (
              <PriorityBadge priority={complaint.priority} />
            )}
            <span className="text-xs text-gray-400">
              {complaint.replies?.length || 0} replies
            </span>
            {/* Nudge: shown when resolved and unrated */}
            {isCompleted && !complaint.rating && (
              <span className="text-xs text-green-600 font-medium">Rate ★</span>
            )}
            <svg
              className={`w-4 h-4 text-gray-400 transition-transform ${expanded ? "rotate-180" : ""}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </div>
        </div>
      </button>

      {expanded && (
        <div className="border-t border-gray-200 divide-y divide-gray-100">
          {/* Details */}
          <div className="px-4 py-4 space-y-3">
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Details
            </h4>

            <div>
              <p className="text-xs text-gray-400 mb-1">Description</p>
              <p className="text-sm text-gray-800 whitespace-pre-wrap">
                {complaint.description}
              </p>
            </div>

            {complaint.location && (
              <div>
                <p className="text-xs text-gray-400 mb-1">Location</p>
                <p className="text-sm text-gray-800">{complaint.location}</p>
              </div>
            )}

            {complaint.involvedPersons && (
              <div>
                <p className="text-xs text-gray-400 mb-1">Involved Persons</p>
                <p className="text-sm text-gray-800 whitespace-pre-wrap">
                  {complaint.involvedPersons}
                </p>
              </div>
            )}

            {complaint.incidentDate && (
              <div>
                <p className="text-xs text-gray-400 mb-1">Incident Date</p>
                <p className="text-sm text-gray-800">
                  {new Date(complaint.incidentDate).toLocaleString()}
                </p>
              </div>
            )}
          </div>

          {/* Attachments */}
          {complaint.media?.length > 0 && (
            <div className="px-4 py-4">
              <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
                Attachments
              </h4>
              <div className="flex flex-wrap gap-2">
                {complaint.media.map((m) =>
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
                        className="h-20 w-20 object-cover rounded-lg border border-gray-200 hover:opacity-80 transition"
                      />
                    </a>
                  ) : (
                    <a
                      key={m.id}
                      href={`http://localhost:5001/uploads/${m.filename}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1.5 text-xs text-blue-600 hover:underline bg-gray-50 border border-gray-200 rounded px-2 py-1.5"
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

          {/* Replies */}
          <div className="px-4 py-4">
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
              Replies
            </h4>
            <ReplyThread replies={complaint.replies} />

            {isCompleted && (
              <RatingSection complaint={complaint} onRated={onRated} />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function MyComplaints() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { user, userLogout } = useAuth();
  const [page, setPage] = useState(1);

  // isFetching also covers background refetches, not just first load
  const { data, isFetching, isError } = useQuery({
    queryKey: ["myComplaints", page],
    queryFn: () => getMyComplaints({ page, limit: 10 }).then((r) => r.data),
  });

  const handleLogout = () => {
    userLogout();
    navigate("/login");
  };

  // Invalidate current page only — preserve other pages' cache
  const handleRated = () => {
    queryClient.invalidateQueries(["myComplaints", page]);
  };

  const complaints = data?.data || [];
  const totalPages = data?.pagination?.totalPages || 1;

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">My Complaints</h1>
            {user && (
              <p className="text-gray-500 text-sm mt-1">
                {user.fullName || user.email}
              </p>
            )}
          </div>
          <div className="flex items-center gap-3">
            <Link to="/" className="text-sm text-blue-600 hover:underline">
              ← Submit new
            </Link>
            <button
              onClick={handleLogout}
              className="text-sm text-gray-500 hover:text-gray-700 border border-gray-300 px-3 py-1.5 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
            >
              Sign out
            </button>
          </div>
        </div>

        {isFetching && (
          <div className="flex justify-center py-12">
            <Spinner size="lg" />
          </div>
        )}

        {isError && (
          <div className="text-center py-8 text-red-500">
            Failed to load complaints. Please try again.
          </div>
        )}

        {!isFetching && complaints.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            You have no complaints yet.{" "}
            <Link to="/" className="text-blue-600 hover:underline">
              Submit one
            </Link>
            .
          </div>
        )}

        {complaints.length > 0 && (
          <>
            <div className="space-y-3">
              {complaints.map((c) => (
                <ComplaintCard
                  key={c.id ?? c._id}
                  complaint={c}
                  onRated={handleRated}
                />
              ))}
            </div>
            <Pagination
              page={page}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          </>
        )}
      </div>
    </div>
  );
}
