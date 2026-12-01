import { Link, NavLink, Outlet } from "react-router-dom";

import { useAuth } from "../features/auth/useAuth";
import { useModuleEnabled, usePermission } from "../features/auth/usePermission";

import "./AppShell.scss";

export function AppShell() {
  const { profile, status, onboardingRequired, isPlatformAdmin } = useAuth();
  const gymName = profile?.current_gym?.name;
  const role = profile?.current_gym?.role;
  const isOwner = role === "GYM_OWNER";
  const showGymNav = !onboardingRequired && Boolean(profile?.current_gym);
  // Hooks must be called unconditionally (no `&&` short-circuit between hook calls).
  const coreOpsModuleOn = useModuleEnabled("core_ops");
  const expensesModuleOn = useModuleEnabled("expenses");
  const inventoryModuleOn = useModuleEnabled("inventory");
  const reportsModuleOn = useModuleEnabled("financial_reports");
  const canViewMembers = usePermission("members.view");
  const canViewAttendance = usePermission("attendance.view");
  const canViewPlans = usePermission("plans.view");
  const canViewPayments = usePermission("payments.view");
  const canViewExpenses = usePermission("expenses.view");
  const canViewProducts = usePermission("products.view");
  const canViewRefunds = usePermission("refunds.view");
  const canViewCashFlow = usePermission("reports.cash_flow.view");
  const canViewEarnings = usePermission("reports.earnings.view");
  const canViewValuation = usePermission("reports.inventory_valuation.view");
  const showMembers = coreOpsModuleOn && canViewMembers;
  const showAttendance = coreOpsModuleOn && canViewAttendance;
  const showPlans = coreOpsModuleOn && canViewPlans;
  const showPayments = coreOpsModuleOn && canViewPayments;
  const showExpenses = expensesModuleOn && canViewExpenses;
  const showProducts = inventoryModuleOn && canViewProducts;
  const showRefunds = expensesModuleOn && canViewRefunds;
  const showReports =
    reportsModuleOn && (canViewCashFlow || canViewEarnings || canViewValuation);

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

      {(showGymNav || isPlatformAdmin) && (
        <nav className="app-shell__nav" aria-label="Primary">
          {showGymNav && (
            <>
              <NavLink to="/" end className={({ isActive }) => (isActive ? "is-active" : undefined)}>
                Dashboard
              </NavLink>
              {showMembers && (
                <NavLink
                  to="/members"
                  className={({ isActive }) => (isActive ? "is-active" : undefined)}
                >
                  Members
                </NavLink>
              )}
              {showAttendance && (
                <NavLink
                  to="/attendance"
                  className={({ isActive }) => (isActive ? "is-active" : undefined)}
                >
                  Attendance
                </NavLink>
              )}
              {showPlans && (
                <NavLink
                  to="/plans"
                  className={({ isActive }) => (isActive ? "is-active" : undefined)}
                >
                  Plans
                </NavLink>
              )}
              {showPayments && (
                <NavLink
                  to="/payments/dues"
                  className={({ isActive }) => (isActive ? "is-active" : undefined)}
                >
                  Payments
                </NavLink>
              )}
              {showExpenses && (
                <NavLink
                  to="/expenses"
                  className={({ isActive }) => (isActive ? "is-active" : undefined)}
                >
                  Expenses
                </NavLink>
              )}
              {showRefunds && (
                <NavLink
                  to="/refunds"
                  className={({ isActive }) => (isActive ? "is-active" : undefined)}
                >
                  Refunds
                </NavLink>
              )}
              {showProducts && (
                <NavLink
                  to="/products"
                  className={({ isActive }) => (isActive ? "is-active" : undefined)}
                >
                  Products
                </NavLink>
              )}
              {showReports && (
                <NavLink
                  to="/reports"
                  className={({ isActive }) => (isActive ? "is-active" : undefined)}
                >
                  Reports
                </NavLink>
              )}
              {isOwner && (
                <NavLink
                  to="/billing"
                  className={({ isActive }) => (isActive ? "is-active" : undefined)}
                >
                  Billing
                </NavLink>
              )}
              {isOwner && (
                <NavLink
                  to="/settings/staff"
                  className={({ isActive }) => (isActive ? "is-active" : undefined)}
                >
                  Staff
                </NavLink>
              )}
              <NavLink
                to="/system"
                className={({ isActive }) => (isActive ? "is-active" : undefined)}
              >
                System
              </NavLink>
            </>
          )}
          {isPlatformAdmin && (
            <NavLink
              to="/platform"
              className={({ isActive }) => (isActive ? "is-active" : undefined)}
            >
              Platform
            </NavLink>
          )}
        </nav>
      )}

      <main className="app-shell__main">
        <Outlet />
      </main>
    </div>
  );
}
