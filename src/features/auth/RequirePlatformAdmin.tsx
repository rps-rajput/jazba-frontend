import { Outlet } from "react-router-dom";

import { AccessDenied } from "./AccessDenied";
import { useAuth } from "./useAuth";

export function RequirePlatformAdmin() {
  const { status, isPlatformAdmin } = useAuth();

  if (status === "loading") {
    return (
      <div className="auth-gate">
        <p>Checking your session…</p>
      </div>
    );
  }

  if (!isPlatformAdmin) {
    return (
      <AccessDenied
        title="Platform"
        message="Platform Super Admin access is required."
      />
    );
  }

  return <Outlet />;
}
