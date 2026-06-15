import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function AdminLayout({ children }) {
  const { agent, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate("/admin");
  };

  // Active state based on exact path match.
  const navLink = (to, label) => {
    const active = location.pathname === to;

    return (
      <Link
        to={to}
        className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
          active
            ? "bg-blue-100 text-blue-700"
            : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
        }`}
      >
        {label}
      </Link>
    );
  };

  // Role is derived once from auth context (decoded JWT at login).
  const isAdmin = agent?.isAdmin;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-6">
              <span className="text-lg font-semibold text-gray-900">
                Complaint Admin
              </span>

              <nav className="hidden sm:flex items-center gap-1">
                {navLink("/admin/complaints", "Complaints")}
                {navLink("/admin/stats", "Statistics")}
                {navLink("/admin/agents", "Agents")}
              </nav>
            </div>

            <div className="flex items-center gap-4">
              {agent && (
                <div className="hidden sm:flex items-center gap-2">
                  <span className="text-sm text-gray-600">
                    {agent.fullName}
                  </span>

                  {isAdmin && (
                    <span className="text-xs font-medium bg-purple-100 text-purple-700 px-2 py-0.5 rounded">
                      Admin
                    </span>
                  )}
                </div>
              )}

              <button
                onClick={handleLogout}
                className="text-sm text-red-600 hover:text-red-700 font-medium"
              >
                Logout
              </button>
            </div>
          </div>

          {/* Mobile navigation (separate layout to avoid header complexity) */}
          <nav className="sm:hidden flex gap-1 pb-2">
            {navLink("/admin/complaints", "Complaints")}
            {navLink("/admin/stats", "Statistics")}
            {navLink("/admin/agents", "Agents")}
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {children}
      </main>
    </div>
  );
}
