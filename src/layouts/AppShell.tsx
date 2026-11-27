import { Link, NavLink, Outlet } from "react-router-dom";

import { useAuth } from "../features/auth/useAuth";

import "./AppShell.scss";

export function AppShell() {
  const { profile, status, onboardingRequired } = useAuth();
  const gymName = profile?.current_gym?.name;
  const role = profile?.current_gym?.role;

  return (
    <div className="app-shell">
      <header className="app-shell__header">
        <div>
          <p className="app-shell__eyebrow">RUVIQ</p>
          <h1 className="app-shell__brand">JAZBA</h1>
          {gymName && (
            <p className="app-shell__gym">
              {gymName}
              {role ? ` · ${role}` : ""}
            </p>
          )}
        </div>
        <div className="app-shell__meta">
          {status === "ready" && profile?.user.email && (
            <p className="app-shell__user">{profile.user.email}</p>
          )}
          {status === "ready" && (
            <Link className="app-shell__logout" to="/logout">
              Sign out
            </Link>
          )}
          <p className="app-shell__phase">Phase 3</p>
        </div>
      </header>

      {!onboardingRequired && (
        <nav className="app-shell__nav" aria-label="Primary">
          <NavLink to="/" end className={({ isActive }) => (isActive ? "is-active" : undefined)}>
            Dashboard
          </NavLink>
          <NavLink
            to="/members"
            className={({ isActive }) => (isActive ? "is-active" : undefined)}
          >
            Members
          </NavLink>
          <NavLink
            to="/attendance"
            className={({ isActive }) => (isActive ? "is-active" : undefined)}
          >
            Attendance
          </NavLink>
          <NavLink
            to="/plans"
            className={({ isActive }) => (isActive ? "is-active" : undefined)}
          >
            Plans
          </NavLink>
          <NavLink
            to="/payments/dues"
            className={({ isActive }) => (isActive ? "is-active" : undefined)}
          >
            Payments
          </NavLink>
          <NavLink
            to="/system"
            className={({ isActive }) => (isActive ? "is-active" : undefined)}
          >
            System
          </NavLink>
        </nav>
      )}

      <main className="app-shell__main">
        <Outlet />
      </main>
    </div>
  );
}
