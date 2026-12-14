
import { useAuth } from "../hooks/useAuth";
import { useNavigate } from "react-router-dom";

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <nav className="sticky top-0 z-20 border-b border-gray-200 bg-white/90 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-3">
        {/* Logo */}
        <button
          onClick={() => navigate("/")}
          className="flex items-center gap-3"
        >
          <span className="text-2xl" aria-hidden="true">
            🏋️
          </span>

          <span className="text-xl font-bold text-blue-600">
            FitTrack
          </span>
        </button>

        {/* Navigation Links */}
        <div className="hidden items-center gap-6 sm:flex">
          <a
            href="#features"
            className="text-gray-600 transition-colors hover:text-blue-600"
          >
            Features
          </a>

          <a
            href="#about"
            className="text-gray-600 transition-colors hover:text-blue-600"
          >
            About
          </a>
        </div>

        {/* User Actions */}
        <div className="flex items-center gap-3">
          {!user ? (
            <button
              onClick={() => navigate("/login")}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700"
            >
              Get Started
            </button>
          ) : (
            <>
              <span className="font-medium text-gray-800">
                {user.full_name || user.name || "User"}
              </span>

              {user.role === "patient" ? (
                <button
                  onClick={() => navigate("/patient-dashboard")}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                >
                  Dashboard
                </button>
              ) : (
                <button onClick={handleLogout} className="rounded-lg bg-gray-200 px-4 py-2 text-sm font-medium text-gray-800 transition-colors hover:bg-gray-300">
                  Logout
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
