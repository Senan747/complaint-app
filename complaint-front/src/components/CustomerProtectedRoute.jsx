import { Navigate } from "react-router-dom";

// Separate guard for customer routes.
export default function CustomerProtectedRoute({ children }) {
  const token = localStorage.getItem("userToken");

  // Only check presence; API handles expiration via 401 responses.
  if (!token) return <Navigate to="/login" replace />;

  return children;
}
