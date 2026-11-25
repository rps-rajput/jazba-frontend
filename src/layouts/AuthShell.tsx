import { Outlet } from "react-router-dom";

import "./AuthShell.scss";

export function AuthShell() {
  return (
    <div className="auth-shell">
      <header className="auth-shell__header">
        <p className="auth-shell__eyebrow">RUVIQ</p>
        <h1 className="auth-shell__brand">JAZBA</h1>
        <p className="auth-shell__tagline">Gym management for growing fitness businesses</p>
      </header>
      <main className="auth-shell__main">
        <Outlet />
      </main>
    </div>
  );
}
