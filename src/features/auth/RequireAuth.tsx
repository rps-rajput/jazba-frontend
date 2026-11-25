import { Navigate, Outlet, useLocation } from "react-router-dom";

import { useAuth } from "./useAuth";

export function RequireAuth() {
  const { status, onboardingRequired, error, passwordRecovery } = useAuth();
  const location = useLocation();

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

  if (status === "unauthenticated") {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (status === "error") {
    return (
      <div className="auth-gate">
        <p className="is-error">{error ?? "Authentication failed."}</p>
        <p>
          <a href="/login">Back to login</a>
        </p>
      </div>
    );
  }

  if (onboardingRequired && location.pathname !== "/onboarding") {
    return <Navigate to="/onboarding" replace />;
  }

  if (!onboardingRequired && location.pathname === "/onboarding") {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
