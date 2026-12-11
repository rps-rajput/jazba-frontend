import { Navigate, Outlet, useLocation } from "react-router-dom";

import { useAuth } from "./useAuth";

export function RequireAuth() {
  const {
    status,
    onboardingRequired,
    error,
    passwordRecovery,
    inviteAccept,
    isPlatformAdmin,
    profile,
  } = useAuth();
  const location = useLocation();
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

  if (inviteAccept && location.pathname !== "/accept-invite") {
    return <Navigate to="/accept-invite" replace />;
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

  // Platform admins and active staff skip gym-create onboarding (A§11).
  // Invite accept path is exempt from the onboarding redirect.
  const forceOnboarding =
    onboardingRequired &&
    !isPlatformAdmin &&
    location.pathname !== "/onboarding" &&
    location.pathname !== "/accept-invite";

  if (forceOnboarding) {
    return <Navigate to="/onboarding" replace />;
  }

  if (!onboardingRequired && location.pathname === "/onboarding") {
    return <Navigate to={isPlatformAdmin && !hasGym ? "/platform" : "/app"} replace />;
  }

  return <Outlet />;
}
