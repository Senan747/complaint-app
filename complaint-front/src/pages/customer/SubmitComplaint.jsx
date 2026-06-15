import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { submitComplaint, rateComplaint } from "../../api/complaints";
import { useAuth } from "../../context/AuthContext";
import Spinner from "../../components/Spinner";

const schema = z.object({
  title: z.string().min(1, "Title is required").max(255, "Max 255 characters"),
  description: z.string().min(1, "Description is required"),
  location: z
    .string()
    .max(500, "Max 500 characters")
    .optional()
    .or(z.literal("")),
  involvedPersons: z.string().optional().or(z.literal("")),
  incidentDate: z.string().optional().or(z.literal("")),
});

// Mirror server multer limits client-side to fail fast
const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "application/pdf",
];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB — matches server limit
const MAX_FILES = 5;

export default function SubmitComplaint() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [successData, setSuccessData] = useState(null);
  const [hovered, setHovered] = useState(0);
  const [rating, setRating] = useState(0);
  const [ratingSubmitted, setRatingSubmitted] = useState(false);
  const [files, setFiles] = useState([]);
  const [fileError, setFileError] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) });

  const handleFileChange = (e) => {
    setFileError("");
    const selected = Array.from(e.target.files);
    if (selected.length > MAX_FILES) {
      setFileError(`Maximum ${MAX_FILES} files allowed`);
      e.target.value = "";
      return;
    }
    const invalid = selected.filter((f) => !ALLOWED_TYPES.includes(f.type));
    if (invalid.length) {
      setFileError("Only JPEG, PNG, WebP, GIF and PDF files are allowed");
      e.target.value = "";
      return;
    }
    const tooBig = selected.filter((f) => f.size > MAX_FILE_SIZE);
    if (tooBig.length) {
      setFileError("Each file must be under 10 MB");
      e.target.value = "";
      return;
    }
    setFiles(selected);
  };

  const removeFile = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const onSubmit = async (data) => {
    const payload = { title: data.title, description: data.description };
    if (data.location) payload.location = data.location;
    if (data.involvedPersons) payload.involvedPersons = data.involvedPersons;
    // Convert to ISO 8601 for the server
    if (data.incidentDate)
      payload.incidentDate = new Date(data.incidentDate).toISOString();
    try {
      const res = await submitComplaint(payload, files);
      setSuccessData(res.data.data);
      setRating(0);
      setRatingSubmitted(false);
      setFiles([]);
      reset();
      // Invalidate so MyComplaints shows the new complaint
      queryClient.invalidateQueries({ queryKey: ["myComplaints"] });
    } catch (err) {
      toast.error(err.response?.data?.message || "Something went wrong");
    }
  };

  // Optimistic update — stars freeze immediately on click
  const handleRate = async (value) => {
    // Prevent double-submit
    if (ratingSubmitted) return;
    setRating(value);
    try {
      await rateComplaint(successData._id || successData.id, value);
      setRatingSubmitted(true);
    } catch {
      toast.error("Failed to submit rating");
      setRating(0);
    }
  };

  if (successData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg
              className="w-8 h-8 text-green-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Complaint Submitted!
          </h2>
          <div className="border-t border-gray-100 pt-5 mb-5">
            {ratingSubmitted ? (
              <p className="text-sm text-green-600 font-medium">
                Thank you for your feedback!
              </p>
            ) : (
              <>
                <p className="text-sm text-gray-500 mb-3">
                  How would you rate your experience?
                </p>
                <div className="flex justify-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => handleRate(star)}
                      onMouseEnter={() => setHovered(star)}
                      onMouseLeave={() => setHovered(0)}
                      className="p-1 transition-transform hover:scale-110 cursor-pointer"
                    >
                      <svg
                        className={`w-8 h-8 transition-colors ${
                          star <= (hovered || rating)
                            ? "text-yellow-400"
                            : "text-gray-300"
                        }`}
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="flex flex-col gap-3">
            <button
              onClick={() => setSuccessData(null)}
              className="w-full py-2.5 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors cursor-pointer"
            >
              Submit Another
            </button>
            <Link
              to="/my-complaints"
              className="text-sm text-blue-600 hover:underline cursor-pointer"
            >
              View my complaints →
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-lg mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div className="text-center flex-1">
            <h1 className="text-3xl font-bold text-gray-900">
              Submit a Complaint
            </h1>
            <p className="text-gray-500 mt-2">
              We'll review your complaint and get back to you.
            </p>
          </div>
          <div className="flex flex-col items-end gap-1 text-right text-sm text-gray-500 min-w-fit">
            <span>{user?.fullName}</span>
            <Link to="/my-complaints" className="text-blue-600 hover:underline">
              My complaints →
            </Link>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 sm:p-8">
          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="space-y-5"
          >
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Title <span className="text-red-500">*</span>
              </label>
              <input
                {...register("title")}
                placeholder="Brief description of your complaint"
                className={`w-full px-3 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition ${
                  errors.title ? "border-red-400" : "border-gray-300"
                }`}
              />
              {errors.title && (
                <p className="mt-1 text-xs text-red-500">
                  {errors.title.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description <span className="text-red-500">*</span>
              </label>
              <textarea
                {...register("description")}
                rows={4}
                placeholder="Explain the reason and details of your complaint"
                className={`w-full px-3 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition resize-none ${
                  errors.description ? "border-red-400" : "border-gray-300"
                }`}
              />
              {errors.description && (
                <p className="mt-1 text-xs text-red-500">
                  {errors.description.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Location{" "}
                <span className="text-gray-400 text-xs">(optional)</span>
              </label>
              <input
                {...register("location")}
                placeholder="Where did this happen?"
                className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
              />
              {errors.location && (
                <p className="mt-1 text-xs text-red-500">
                  {errors.location.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Involved Persons{" "}
                <span className="text-gray-400 text-xs">(optional)</span>
              </label>
              <textarea
                {...register("involvedPersons")}
                rows={2}
                placeholder="Names or roles of people involved"
                className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition resize-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Incident Date{" "}
                <span className="text-gray-400 text-xs">(optional)</span>
              </label>
              <input
                {...register("incidentDate")}
                type="datetime-local"
                className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Any files you can share related to the complaint{" "}
                <span className="text-gray-400 text-xs">
                  (optional, max {MAX_FILES} files, 10 MB each)
                </span>
              </label>
              <label className="flex items-center gap-2 w-full px-3 py-2.5 border border-dashed border-gray-300 rounded-lg text-sm text-gray-500 cursor-pointer hover:border-blue-400 hover:text-blue-500 transition">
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
                    d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13"
                  />
                </svg>
                <span>
                  {files.length
                    ? `${files.length} file(s) selected`
                    : "Click to attach images or PDF"}
                </span>
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp,image/gif,application/pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
              {fileError && (
                <p className="mt-1 text-xs text-red-500">{fileError}</p>
              )}
              {files.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {files.map((f, i) => (
                    <li
                      key={i}
                      className="flex items-center justify-between text-xs text-gray-600 bg-gray-50 rounded px-2 py-1"
                    >
                      <span className="truncate max-w-[80%]">{f.name}</span>
                      <button
                        type="button"
                        onClick={() => removeFile(i)}
                        className="text-red-400 hover:text-red-600 ml-2 flex-shrink-0"
                      >
                        ✕
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              {isSubmitting && <Spinner size="sm" />}
              {isSubmitting ? "Submitting..." : "Submit Complaint"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
