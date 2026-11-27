import { Outlet } from "react-router-dom";

import "./PublicShell.scss";

export function PublicShell() {
  return (
    <div className="public-shell">
      <header className="public-shell__header">
        <p className="public-shell__eyebrow">RUVIQ</p>
        <h1 className="public-shell__brand">JAZBA</h1>
        <p className="public-shell__tagline">Member check-in</p>
      </header>
      <main className="public-shell__main">
        <Outlet />
      </main>
    </div>
  );
}
