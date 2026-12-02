import { Outlet } from "react-router-dom";

import "./AuthShell.scss";

export function AuthShell() {
  return (
    <div className="auth-shell">
      <header className="auth-shell__header">
        <img
          className="auth-shell__logo"
          src="/brand/jazba-badge.png"
          alt="JAZBA"
          width={120}
          height={120}
        />
        <p className="auth-shell__tagline">Gym management for growing fitness businesses</p>
      </header>
      <main className="auth-shell__main">
        <Outlet />
      </main>
    </div>
  );
}
