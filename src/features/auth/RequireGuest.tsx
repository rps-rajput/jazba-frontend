import { Navigate, Outlet } from "react-router-dom";

import { useAuth } from "./useAuth";

export function RequireGuest() {
  const { status, onboardingRequired, passwordRecovery } = useAuth();

  if (status === "loading") {
    return (
      <div className="auth-gate">
        <p>Checking your session…</p>
      </div>
    );
  }

  if (passwordRecovery) {
    return <Navigate to="/reset-password" replace />;
  }

  if (status === "ready") {
    return <Navigate to={onboardingRequired ? "/onboarding" : "/"} replace />;
  }

  return <Outlet />;
}
