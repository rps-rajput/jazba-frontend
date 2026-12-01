import { Outlet } from "react-router-dom";

import { useAuth } from "./useAuth";

import "../platform/PlatformPage.scss";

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
      <section className="platform">
        <h2>Platform</h2>
        <p>Platform Super Admin access is required.</p>
      </section>
    );
  }

  return <Outlet />;
}
