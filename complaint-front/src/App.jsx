import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import "./App.css";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import CustomerProtectedRoute from "./components/CustomerProtectedRoute";

import SubmitComplaint from "./pages/customer/SubmitComplaint";
import MyComplaints from "./pages/customer/MyComplaints";
import CustomerLogin from "./pages/customer/Login";
import CustomerRegister from "./pages/customer/Register";
import AdminLogin from "./pages/admin/Login";
import AdminComplaints from "./pages/admin/Complaints";
import ComplaintDetail from "./pages/admin/ComplaintDetail";
import Stats from "./pages/admin/Stats";
import Agents from "./pages/admin/Agents";

// Outside component tree — survives re-renders without losing cache
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route
              path="/"
              element={
                <CustomerProtectedRoute>
                  <SubmitComplaint />
                </CustomerProtectedRoute>
              }
            />
            <Route path="/login" element={<CustomerLogin />} />
            <Route path="/register" element={<CustomerRegister />} />
            <Route
              path="/my-complaints"
              element={
                <CustomerProtectedRoute>
                  <MyComplaints />
                </CustomerProtectedRoute>
              }
            />
            <Route path="/admin" element={<AdminLogin />} />
            <Route
              path="/admin/complaints"
              element={
                <ProtectedRoute>
                  <AdminComplaints />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/complaints/:id"
              element={
                <ProtectedRoute>
                  <ComplaintDetail />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/stats"
              element={
                <ProtectedRoute>
                  <Stats />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/agents"
              element={
                <ProtectedRoute>
                  <Agents />
                </ProtectedRoute>
              }
            />
            {/* Catch-all redirects unknown paths to root */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
        {/* Outside BrowserRouter — still reachable within the same React tree */}
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3500,
            style: {
              background: "#1f2937",
              color: "#f9fafb",
              fontSize: "14px",
            },
          }}
        />
      </AuthProvider>
    </QueryClientProvider>
  );
}
