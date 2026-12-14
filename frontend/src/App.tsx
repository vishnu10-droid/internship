"use client";

import { useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useNavigate,
} from "react-router-dom";
import { useAuth } from "./hooks/useAuth";
import { ExerciseLibrary } from "./pages/patient/ExerciseLibrary";
import { PatientDashboard } from "./pages/patient/Dashboard";
import { PhysioDashboard } from "./pages/physio/Dashboard";
import { AdminDashboard } from "./pages/admin/Dashboard";
import { AdminUsers } from "./pages/admin/AdminUsers";
import { AdminPhysios } from "./pages/admin/AdminPhysios";
import { AdminExerciseLibrary } from "./pages/admin/AdminExerciseLibrary";
import { LandingPage } from "./pages/landing";
import { LoginPage } from "./pages/auth/Login";
import { RegisterPage } from "./pages/auth/Register";
import { OnboardingPage } from "./pages/auth/Onboarding";
import { MotionTrackingPage } from "./pages/monitoring/MotionTracking";
import { RecoveryReports } from "./pages/patient/RecoveryReports";
import { TodayExercisePlayer } from "./pages/patient/ExercisePlayer";
import { PainTracker } from "./pages/patient/PainTracker";
import { AdherenceAnalytics } from "./pages/physio/AdherenceAnalytics";
import { AlertsPage } from "./pages/physio/AlertsPage";
import { RecoveryReportsPhysio } from "./pages/physio/RecoveryReportsPhysio";
import { ExercisePlanBuilder } from "./pages/physio/ExercisePlanBuilder";
import { AppointmentsPage } from "./pages/patient/AppointmentsPage";
import { SettingsPagePatient } from "./pages/patient/SettingsPagePatient";
import { PhysioPatients } from "./pages/physio/PhysioPatients";
import { SettingsPagePhysio } from "./pages/physio/SettingsPagePhysio";
import { PlatformAnalyticsAdmin } from "./pages/admin/PlatformAnalyticsAdmin";
import { AuditLogs } from "./pages/admin/AuditLogs";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { Inter } from "next/font/google";

const inter = Inter({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
});

export function App() {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isLoading && user) {
      const role = user.user_metadata?.role;
      if (role === "physiotherapist") {
        navigate("/physio-dashboard", { replace: true });
      } else if (role === "admin") {
        navigate("/admin-dashboard", { replace: true });
      } else {
        navigate("/patient-dashboard", { replace: true });
      }
    }
  }, [user, isLoading, navigate]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/onboarding" element={<OnboardingPage />} />
        <Route path="/monitoring" element={<MotionTrackingPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/patient-dashboard" replace />} />

        <Route
          path="/patient-dashboard"
          element={<ProtectedRoute role="patient"><PatientDashboard /></ProtectedRoute>}
        />
        <Route
          path="/exercises"
          element={<ProtectedRoute role="patient"><ExerciseLibrary /></ProtectedRoute>}
        />
        <Route
          path="/start-session"
          element={<ProtectedRoute role="patient"><TodayExercisePlayer /></ProtectedRoute>}
        />
        <Route
          path="/my-progress"
          element={<ProtectedRoute role="patient"><RecoveryReports /></ProtectedRoute>}
        />
        <Route
          path="/pain-tracker"
          element={<ProtectedRoute role="patient"><PainTracker /></ProtectedRoute>}
        />
        <Route
          path="/appointments"
          element={<ProtectedRoute role="patient"><AppointmentsPage /></ProtectedRoute>}
        />
        <Route
          path="/patient-settings"
          element={<ProtectedRoute role="patient"><SettingsPagePatient /></ProtectedRoute>}
        />

        <Route
          path="/physio-dashboard"
          element={<ProtectedRoute role="physiotherapist"><PhysioDashboard /></ProtectedRoute>}
        />
        <Route
          path="/physio-patients"
          element={<ProtectedRoute role="physiotherapist"><PhysioPatients /></ProtectedRoute>}
        />
        <Route
          path="/physio-plans"
          element={<ProtectedRoute role="physiotherapist"><ExercisePlanBuilder /></ProtectedRoute>}
        />
        <Route
          path="/physio-adherence"
          element={<ProtectedRoute role="physiotherapist"><AdherenceAnalytics /></ProtectedRoute>}
        />
        <Route
          path="/physio-alerts"
          element={<ProtectedRoute role="physiotherapist"><AlertsPage /></ProtectedRoute>}
        />
        <Route
          path="/physio-reports"
          element={<ProtectedRoute role="physiotherapist"><RecoveryReportsPhysio /></ProtectedRoute>}
        />
        <Route
          path="/physio-settings"
          element={<ProtectedRoute role="physiotherapist"><SettingsPagePhysio /></ProtectedRoute>}
        />

        <Route
          path="/admin-dashboard"
          element={<ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>}
        />
        <Route
          path="/admin-users"
          element={<ProtectedRoute role="admin"><AdminUsers /></ProtectedRoute>}
        />
        <Route
          path="/admin-physiotherapists"
          element={<ProtectedRoute role="admin"><AdminPhysios /></ProtectedRoute>}
        />
        <Route
          path="/admin-exercise-library"
          element={<ProtectedRoute role="admin"><AdminExerciseLibrary /></ProtectedRoute>}
        />
        <Route
          path="/admin-analytics"
          element={<ProtectedRoute role="admin"><PlatformAnalyticsAdmin /></ProtectedRoute>}
        />
        <Route
          path="/admin-logs"
          element={<ProtectedRoute role="admin"><AuditLogs /></ProtectedRoute>}
        />

        <Route path="/monitoring" element={<MotionTrackingPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
