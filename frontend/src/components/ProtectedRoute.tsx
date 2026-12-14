"use client";

import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

const roleDashboard = {
  patient: "/patient-dashboard",
  physiotherapist: "/physio-dashboard",
  admin: "/admin-dashboard",
};

export function ProtectedRoute({ children, role }: { children: React.ReactNode; role?: "patient" | "physiotherapist" | "admin" }) {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      navigate("/login", { replace: true });
      return;
    }
    const userRole = user.user_metadata?.role;
    if (role && userRole !== role) {
      navigate(roleDashboard[userRole as keyof typeof roleDashboard] || "/patient-dashboard", { replace: true });
      return;
    }
  }, [user, isLoading, role, navigate]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  if (!user) return null;
  if (role && user.user_metadata?.role !== role) return null;

  return <>{children}</>;
}

export default ProtectedRoute;
