import { Outlet } from "react-router-dom";

import "./PublicShell.scss";

export function PublicShell() {
  return (
    <div className="public-shell">
      <header className="public-shell__header">
        <img
          className="public-shell__logo"
          src="/brand/jazba-badge.png"
          alt="JAZBA"
          width={96}
          height={96}
        />
        <p className="public-shell__tagline">Member check-in</p>
      </header>
      <main className="public-shell__main">
        <Outlet />
      </main>
    </div>
  );
}
