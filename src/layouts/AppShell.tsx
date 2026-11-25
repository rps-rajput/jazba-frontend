import { Outlet } from "react-router-dom";

import "./AppShell.scss";

export function AppShell() {
  return (
    <div className="app-shell">
      <header className="app-shell__header">
        <div>
          <p className="app-shell__eyebrow">RUVIQ</p>
          <h1 className="app-shell__brand">JAZBA</h1>
        </div>
        <p className="app-shell__phase">Phase 0 foundation</p>
      </header>
      <main className="app-shell__main">
        <Outlet />
      </main>
    </div>
  );
}
