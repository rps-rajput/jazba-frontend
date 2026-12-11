import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";

import { useAuth } from "../features/auth/useAuth";
import { useModuleEnabled, usePermission } from "../features/auth/usePermission";
import {
  IconAttendance,
  IconBilling,
  IconDashboard,
  IconExpenses,
  IconGyms,
  IconMembers,
  IconModules,
  IconPayments,
  IconPlans,
  IconProducts,
  IconRefunds,
  IconReports,
  IconStaff,
  IconSupport,
  IconSystem,
} from "./navIcons";

import "./AppShell.scss";

const BADGE_SRC = "/brand/jazba-badge.png";
const SIDEBAR_STORAGE_KEY = "jazba.sidebarExpanded";
const MOBILE_MQ = "(max-width: 959px)";
const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

function navClassName({ isActive }: { isActive: boolean }) {
  return isActive ? "is-active" : undefined;
}

function isMobileViewport(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia(MOBILE_MQ).matches;
}

function readInitialSidebarExpanded(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const stored = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
    if (stored === "0") return false;
    if (stored === "1") return true;
  } catch {
    /* ignore */
  }
  return !isMobileViewport();
}

function NavItem({
  to,
  end,
  icon,
  label,
}: {
  to: string;
  end?: boolean;
  icon: ReactNode;
  label: string;
}) {
  return (
    <NavLink to={to} end={end} className={navClassName} title={label}>
      <span className="app-shell__nav-icon">{icon}</span>
      <span className="app-shell__nav-label-text">{label}</span>
    </NavLink>
  );
}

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

  const showNav = showGymNav || isPlatformAdmin;
  const [sidebarExpanded, setSidebarExpanded] = useState(readInitialSidebarExpanded);
  const navId = useId();
  const location = useLocation();
  const sidebarRef = useRef<HTMLElement | null>(null);
  const menuToggleRef = useRef<HTMLButtonElement | null>(null);
  const wasMobileRef = useRef(isMobileViewport());

  useEffect(() => {
    if (isMobileViewport()) return;
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, sidebarExpanded ? "1" : "0");
    } catch {
      /* ignore */
    }
  }, [sidebarExpanded]);

  useEffect(() => {
    if (!isMobileViewport()) return;
    setSidebarExpanded(false);
  }, [location.pathname]);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia(MOBILE_MQ);
    function onChange(event: MediaQueryListEvent) {
      if (event.matches) {
        setSidebarExpanded(false);
      } else {
        try {
          const stored = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
          setSidebarExpanded(stored !== "0");
        } catch {
          setSidebarExpanded(true);
        }
      }
      wasMobileRef.current = event.matches;
    }
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const mobileOpen = sidebarExpanded && isMobileViewport();
    if (!mobileOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const sidebar = sidebarRef.current;
    const focusable = sidebar
      ? Array.from(sidebar.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR))
      : [];
    (focusable[0] ?? sidebar)?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSidebarExpanded(false);
        return;
      }
      if (event.key !== "Tab" || focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      menuToggleRef.current?.focus?.();
    };
  }, [sidebarExpanded]);

  function toggleSidebar() {
    setSidebarExpanded((open) => !open);
  }

  return (
    <div
      className={`app-shell${sidebarExpanded ? " is-sidebar-expanded" : " is-sidebar-collapsed"}`}
    >
      <header className="app-shell__header">
        <div className="app-shell__header-start">
          {showNav && (
            <button
              ref={menuToggleRef}
              type="button"
              className={`app-shell__menu-toggle${sidebarExpanded ? " is-open" : ""}`}
              aria-expanded={sidebarExpanded}
              aria-controls={navId}
              aria-label={sidebarExpanded ? "Close navigation" : "Open navigation"}
              onClick={toggleSidebar}
            >
              <span className="app-shell__hamburger" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
            </button>
          )}
          <img
            className="app-shell__logo"
            src={BADGE_SRC}
            alt="JAZBA"
            width={62}
            height={62}
          />
          <div className="app-shell__header-title">
            {gymName ? (
              <p className="app-shell__header-gym">{gymName}</p>
            ) : (
              isPlatformAdmin && (
                <div className="app-shell__header-brand">
                  <p className="app-shell__header-product">JAZBA</p>
                  <p className="app-shell__header-byline">by Ruviq</p>
                </div>
              )
            )}
          </div>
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
        </div>
      </header>

      <div className="app-shell__body">
        {showNav && (
          <button
            type="button"
            className="app-shell__backdrop"
            aria-label="Close navigation"
            tabIndex={-1}
            onClick={() => setSidebarExpanded(false)}
          />
        )}

        {showNav && (
          <aside className="app-shell__sidebar" id={navId} ref={sidebarRef}>
            <div className="app-shell__sidebar-top">
              <button
                type="button"
                className={`app-shell__sidebar-toggle${sidebarExpanded ? " is-open" : ""}`}
                aria-expanded={sidebarExpanded}
                aria-controls={navId}
                aria-label={sidebarExpanded ? "Collapse sidebar" : "Expand sidebar"}
                onClick={toggleSidebar}
              >
                <span className="app-shell__hamburger" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </span>
              </button>
              {(gymName || isPlatformAdmin) && (
                <div className="app-shell__brand-block">
                  {gymName ? (
                    <p className="app-shell__gym">
                      {gymName}
                      {role ? ` · ${role}` : ""}
                    </p>
                  ) : (
                    <p className="app-shell__gym">Platform admin</p>
                  )}
                </div>
              )}
            </div>

            {showGymNav && (
              <nav className="app-shell__nav" aria-label="Primary">
                <NavItem to="/app" end icon={<IconDashboard />} label="Dashboard" />
                {showMembers && (
                  <NavItem to="/members" icon={<IconMembers />} label="Members" />
                )}
                {showAttendance && (
                  <NavItem to="/attendance" icon={<IconAttendance />} label="Attendance" />
                )}
                {showPlans && <NavItem to="/plans" icon={<IconPlans />} label="Plans" />}
                {showPayments && (
                  <NavItem to="/payments/dues" icon={<IconPayments />} label="Payments" />
                )}
                {showExpenses && (
                  <NavItem to="/expenses" icon={<IconExpenses />} label="Expenses" />
                )}
                {showRefunds && (
                  <NavItem to="/refunds" icon={<IconRefunds />} label="Refunds" />
                )}
                {showProducts && (
                  <NavItem to="/products" icon={<IconProducts />} label="Products" />
                )}
                {showReports && (
                  <NavItem to="/reports" icon={<IconReports />} label="Reports" />
                )}
                {isOwner && (
                  <NavItem to="/billing" icon={<IconBilling />} label="Billing" />
                )}
                {isOwner && (
                  <NavItem to="/settings/staff" icon={<IconStaff />} label="Staff" />
                )}
                <NavItem to="/system" icon={<IconSystem />} label="System" />
              </nav>
            )}

            {isPlatformAdmin && (
              <nav className="app-shell__nav app-shell__nav--platform" aria-label="Platform">
                {showGymNav && <p className="app-shell__nav-label">Platform</p>}
                <NavItem to="/platform" end icon={<IconDashboard />} label="Dashboard" />
                <NavItem to="/platform/gyms" icon={<IconGyms />} label="Gyms" />
                <NavItem
                  to="/platform/plans"
                  icon={<IconPlans />}
                  label="Plans & pricing"
                />
                <NavItem to="/platform/billing" icon={<IconBilling />} label="Billing" />
                <NavItem to="/platform/modules" icon={<IconModules />} label="Modules" />
                <NavItem
                  to="/platform/support"
                  icon={<IconSupport />}
                  label="Support sessions"
                />
              </nav>
            )}
          </aside>
        )}

        <main className="app-shell__main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
