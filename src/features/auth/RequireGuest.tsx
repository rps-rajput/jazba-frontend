import { Navigate, Outlet } from "react-router-dom";

import { useAuth } from "./useAuth";

export function RequireGuest() {
  const { status, onboardingRequired, passwordRecovery, inviteAccept, isPlatformAdmin, profile } =
    useAuth();
  const hasGym = Boolean(profile?.current_gym);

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

  if (inviteAccept) {
    return <Navigate to="/accept-invite" replace />;
  }

  if (status === "ready") {
    if (onboardingRequired && !isPlatformAdmin) {
      return <Navigate to="/onboarding" replace />;
    }
    if (isPlatformAdmin && !hasGym) {
      return <Navigate to="/platform" replace />;
    }
    return <Navigate to="/app" replace />;
  }

  return <Outlet />;
}
