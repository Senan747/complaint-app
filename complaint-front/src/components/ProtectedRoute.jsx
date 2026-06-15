import { Navigate } from "react-router-dom";

// Simple auth guard for admin routes.
export default function ProtectedRoute({ children }) {
  const token = localStorage.getItem("token");

  // Redirect unauthenticated users to admin login.
  if (!token) return <Navigate to="/admin" replace />;

  return children;
}
