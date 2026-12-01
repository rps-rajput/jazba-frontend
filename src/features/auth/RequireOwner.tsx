import { Outlet } from "react-router-dom";

import { AccessDenied } from "./AccessDenied";
import { useAuth } from "./useAuth";

/** Route guard for gym-owner-only pages (QR, plan mutation, etc.). */
export function RequireOwner() {
  const { status, profile } = useAuth();
  const isOwner = profile?.current_gym?.role === "GYM_OWNER";

  if (status === "loading") {
    return (
      <div className="auth-gate">
        <p>Checking your access…</p>
      </div>
    );
  }

  if (!profile?.current_gym || !isOwner) {
    return (
      <AccessDenied message="Only the gym owner can access this page." />
    );
  }

  return <Outlet />;
}
