import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, Navigate } from "react-router-dom";

import { useAuth } from "../auth/useAuth";
import { useModuleEnabled, usePermission } from "../auth/usePermission";
import { ApiClientError } from "../../services/apiClient";
import {
  fetchAttendanceMetrics,
  fetchMemberMetrics,
  fetchPaymentMetrics,
} from "../../services/metricsService";
import {
  fetchCashFlowReport,
  fetchEarningsReport,
  fetchInventoryValuationReport,
} from "../../services/reportsService";
import type { AttendanceMetrics } from "../../types/attendance";
import type { MemberMetrics, PaymentMetrics } from "../../types/metrics";

import { localDateInZone, monthStartInZone } from "../../lib/gymTime";
import { DashboardCustomizeModal } from "./DashboardCustomizeModal";
import { DashboardDueSoonModal, DUE_SOON_WINDOW_DAYS } from "./DashboardDueSoonModal";
import { DashboardLiveClock } from "./DashboardLiveClock";
import {
  DASHBOARD_WIDGET_GROUPS,
  MEMBER_METRIC_WIDGETS,
  useDashboardLayout,
  type DashboardWidgetGroup,
  type DashboardWidgetId,
} from "./dashboardLayout";

import "./DashboardPage.scss";

function errorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiClientError) {
    if (err.code === "PERMISSION_DENIED" || err.code === "MODULE_DISABLED") {
      return "";
    }
    return err.message || fallback;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

type FooterLink = { to: string; label: string; testId: string };

function roleLabel(role: string | null | undefined): string {
  if (role === "GYM_OWNER") return "Owner";
  if (role === "GYM_EMPLOYEE") return "Employee";
  return role ?? "—";
}

function parseAmount(value: string | null | undefined): number | null {
  if (value == null || value === "") return null;
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : null;
}

function moneyTone(value: string | null | undefined): "down" | undefined {
  const amount = parseAmount(value);
  return amount != null && amount < 0 ? "down" : undefined;
}

function dueTone(value: string | null | undefined): "warn" | undefined {
  const amount = parseAmount(value);
  return amount != null && amount > 0 ? "warn" : undefined;
}

function formatMoney(currency: string, amount: string): string {
  return `${currency} ${amount}`;
}

function DashboardFooterLinks({ links }: { links: FooterLink[] }) {
  if (links.length === 0) return null;
  return (
    <nav className="dashboard__footer" data-testid="dashboard-footer-links" aria-label="Quick links">
      <span className="dashboard__footer-label">Quick links</span>
      {links.map((link) => (
        <Link
          key={link.to}
          className="dashboard__footer-link"
          to={link.to}
          data-testid={link.testId}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}

function MetricSection({
  title,
  note,
  testId,
  children,
}: {
  title: string;
  note?: string;
  testId?: string;
  children: ReactNode;
}) {
  return (
    <section className="dashboard__section" data-testid={testId}>
      <div className="dashboard__section-head">
        <h3 className="dashboard__section-title">{title}</h3>
        {note ? <p className="dashboard__section-note">{note}</p> : null}
      </div>
      <div className="dashboard__metrics">{children}</div>
    </section>
  );
}

function MetricCard({
  id,
  label,
  value,
  hint,
  to,
  onClick,
  tone,
  staticCard,
}: {
  id: DashboardWidgetId;
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  to?: string;
  onClick?: () => void;
  tone?: "down" | "warn" | "action";
  staticCard?: boolean;
}) {
  const valueClass = [
    "dashboard__metric-value",
    tone === "action" ? "dashboard__metric-value--action" : null,
    tone === "down" ? "dashboard__metric-value--down" : null,
    tone === "warn" ? "dashboard__metric-value--warn" : null,
  ]
    .filter(Boolean)
    .join(" ");
  const content = (
    <>
      <span className="dashboard__metric-label">{label}</span>
      <span className={valueClass}>{value}</span>
      {hint ? <span className="dashboard__metric-hint">{hint}</span> : null}
    </>
  );
  const className = [
    "dashboard__metric",
    staticCard ? "dashboard__metric--static" : null,
  ]
    .filter(Boolean)
    .join(" ");
  if (onClick) {
    return (
      <button
        type="button"
        className={className}
        onClick={onClick}
        data-testid={`dashboard-metric-${id}`}
      >
        {content}
      </button>
    );
  }
  if (to) {
    return (
      <Link className={className} to={to} data-testid={`dashboard-metric-${id}`}>
        {content}
      </Link>
    );
  }
  return (
    <div className={className} data-testid={`dashboard-metric-${id}`}>
      {content}
    </div>
  );
}

export function DashboardPage() {
  const { profile, isPlatformAdmin, status } = useAuth();
  const gym = profile?.current_gym;
  const gymId = gym?.id;
  const gymTimezone = gym?.timezone;
  const isOwner = gym?.role === "GYM_OWNER";
  const canViewMembers = usePermission("members.view");
  const canViewPayments = usePermission("payments.view");
  const canViewAttendance = usePermission("attendance.view");
  const canViewPlans = usePermission("plans.view");
  const reportsOn = useModuleEnabled("financial_reports");
  const inventoryOn = useModuleEnabled("inventory");
  const expensesOn = useModuleEnabled("expenses");
  const cashPerm = usePermission("reports.cash_flow.view");
  const earningsPerm = usePermission("reports.earnings.view");
  const inventoryValuationPerm = usePermission("reports.inventory_valuation.view");
  const costsPerm = usePermission("inventory.costs.view");
  const expensesPerm = usePermission("expenses.view");
  const canCash = reportsOn && cashPerm;
  const canEarnings = reportsOn && earningsPerm;
  const canInventory =
    reportsOn && inventoryOn && inventoryValuationPerm && costsPerm;
  const canExpenses = expensesOn && expensesPerm;
  // Match AppShell: any financial-report view permission under financial_reports.
  const canViewReports =
    reportsOn && (cashPerm || earningsPerm || inventoryValuationPerm);
  const [metrics, setMetrics] = useState<MemberMetrics | null>(null);
  const [paymentMetrics, setPaymentMetrics] = useState<PaymentMetrics | null>(null);
  const [attendanceMetrics, setAttendanceMetrics] = useState<AttendanceMetrics | null>(
    null,
  );
  const [netCash, setNetCash] = useState<string | null>(null);
  const [surplus, setSurplus] = useState<string | null>(null);
  const [stockValue, setStockValue] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(gymId));
  const [error, setError] = useState<string | null>(null);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [dueSoonOpen, setDueSoonOpen] = useState(false);
  const { hiddenIds, hiddenCount, isVisible, setHidden } = useDashboardLayout(
    profile?.user.id,
    gymId,
  );

  const widgetAllowed = useMemo(() => {
    const allowed: Record<DashboardWidgetId, boolean> = {
      "billing.subscription": Boolean(isOwner && gymId),
      "attendance.visitors_today": canViewAttendance,
      "attendance.currently_inside": canViewAttendance,
      "attendance.punches_today": canViewAttendance,
      "attendance.current_shift": canViewAttendance,
      "payments.collections_today": canViewPayments,
      "payments.collections_mtd": canViewPayments,
      "payments.outstanding_total": canViewPayments,
      "payments.members_with_outstanding": canViewPayments,
      "payments.due_soon": canViewPayments,
      "finance.net_cash": canCash,
      "finance.surplus": canEarnings,
      "finance.inventory_value": canInventory,
      "finance.expenses": canExpenses,
      "members.registered": canViewMembers,
      "members.active": canViewMembers,
      "members.without_active": canViewMembers,
      "members.expired": canViewMembers,
      "members.expiring": canViewMembers,
      "members.new_this_month": canViewMembers,
      "workspace.meta": true,
      "workspace.quick_links": true,
    };
    return allowed;
  }, [
    isOwner,
    gymId,
    canViewAttendance,
    canViewPayments,
    canCash,
    canEarnings,
    canInventory,
    canExpenses,
    canViewMembers,
  ]);

  const customizeGroups = useMemo<DashboardWidgetGroup[]>(
    () =>
      DASHBOARD_WIDGET_GROUPS.map((group) => ({
        ...group,
        widgets: group.widgets.filter((widget) => widgetAllowed[widget.id]),
      })).filter((group) => group.widgets.length > 0),
    [widgetAllowed],
  );

  useEffect(() => {
    if (!gymId) {
      setLoading(false);
      setMetrics(null);
      setPaymentMetrics(null);
      setAttendanceMetrics(null);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    // Drop stale values immediately when permission/module context changes.
    if (!canViewMembers) setMetrics(null);
    if (!canViewPayments) setPaymentMetrics(null);
    if (!canViewAttendance) setAttendanceMetrics(null);
    if (!canCash) setNetCash(null);
    if (!canEarnings) setSurplus(null);
    if (!canInventory) setStockValue(null);

    const timezone = gymTimezone ?? "Asia/Kolkata";
    const from = monthStartInZone(timezone);
    const to = localDateInZone(timezone);

    type Task = {
      kind: "members" | "payments" | "attendance" | "cash" | "earnings" | "inventory";
      promise: Promise<unknown>;
    };
    const tasks: Task[] = [];
    if (canViewMembers) {
      tasks.push({
        kind: "members",
        promise: fetchMemberMetrics(gymId, { expiringWithinDays: 7 }, controller.signal),
      });
    }
    if (canViewPayments) {
      tasks.push({
        kind: "payments",
        promise: fetchPaymentMetrics(gymId, controller.signal),
      });
    }
    if (canViewAttendance) {
      tasks.push({
        kind: "attendance",
        promise: fetchAttendanceMetrics(gymId, {}, controller.signal),
      });
    }
    if (canCash) {
      tasks.push({
        kind: "cash",
        promise: fetchCashFlowReport(gymId, { from, to }, controller.signal),
      });
    }
    if (canEarnings) {
      tasks.push({
        kind: "earnings",
        promise: fetchEarningsReport(gymId, { from, to }, controller.signal),
      });
    }
    if (canInventory) {
      tasks.push({
        kind: "inventory",
        promise: fetchInventoryValuationReport(gymId, controller.signal),
      });
    }

    if (tasks.length === 0) {
      setLoading(false);
      return () => controller.abort();
    }

    Promise.allSettled(tasks.map((task) => task.promise))
      .then((results) => {
        if (controller.signal.aborted) return;
        const errors: string[] = [];
        results.forEach((result, index) => {
          const kind = tasks[index]?.kind;
          if (!kind) return;
          if (result.status === "fulfilled") {
            if (kind === "members") {
              setMetrics((result.value as { data: MemberMetrics }).data);
            } else if (kind === "payments") {
              setPaymentMetrics((result.value as { data: PaymentMetrics }).data);
            } else if (kind === "attendance") {
              setAttendanceMetrics((result.value as { data: AttendanceMetrics }).data);
            } else if (kind === "cash") {
              setNetCash(
                (result.value as { data: { totals: { net_cash: string } } }).data.totals
                  .net_cash,
              );
            } else if (kind === "earnings") {
              const totals = (
                result.value as {
                  data: {
                    surplus_partial?: boolean;
                    totals: {
                      estimated_operating_surplus: string | null;
                      partial_operating_surplus?: string | null;
                    };
                  };
                }
              ).data;
              setSurplus(
                totals.surplus_partial
                  ? (totals.totals.partial_operating_surplus ?? null)
                  : totals.totals.estimated_operating_surplus,
              );
            } else if (kind === "inventory") {
              setStockValue(
                (result.value as { data: { totals: { stock_value: string } } }).data
                  .totals.stock_value,
              );
            }
            return;
          }
          if (kind === "members") setMetrics(null);
          if (kind === "payments") setPaymentMetrics(null);
          if (kind === "attendance") setAttendanceMetrics(null);
          if (kind === "cash") setNetCash(null);
          if (kind === "earnings") setSurplus(null);
          if (kind === "inventory") setStockValue(null);
          const message = errorMessage(
            result.reason,
            kind === "members"
              ? "Unable to load member metrics."
              : kind === "payments"
                ? "Unable to load payment metrics."
                : kind === "attendance"
                  ? "Unable to load attendance metrics."
                  : "Unable to load report metrics.",
          );
          if (message) errors.push(message);
        });
        setError(errors.length ? errors.join(" ") : null);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [
    gymId,
    gymTimezone,
    canViewMembers,
    canViewPayments,
    canViewAttendance,
    canCash,
    canEarnings,
    canInventory,
  ]);

  if (isPlatformAdmin && !gymId) {
    return <Navigate to="/platform" replace />;
  }

  const asOf =
    metrics?.as_of_date ??
    paymentMetrics?.as_of_date ??
    attendanceMetrics?.date ??
    "—";
  const currency = gym?.currency_code ?? paymentMetrics?.currency_code ?? "INR";
  const show = (id: DashboardWidgetId) => widgetAllowed[id] && isVisible(id);

  const attendanceCards = [
    show("attendance.visitors_today") && attendanceMetrics && (
      <MetricCard
        key="attendance.visitors_today"
        id="attendance.visitors_today"
        to="/attendance"
        label="Visitors today"
        value={attendanceMetrics.distinct_visitors}
      />
    ),
    show("attendance.currently_inside") && attendanceMetrics && (
      <MetricCard
        key="attendance.currently_inside"
        id="attendance.currently_inside"
        to="/attendance"
        label="Currently inside"
        value={attendanceMetrics.currently_inside}
      />
    ),
    show("attendance.punches_today") && attendanceMetrics && (
      <MetricCard
        key="attendance.punches_today"
        id="attendance.punches_today"
        to="/attendance"
        label="Punches today"
        value={attendanceMetrics.total_punches}
      />
    ),
    show("attendance.current_shift") && attendanceMetrics && (
      <MetricCard
        key="attendance.current_shift"
        id="attendance.current_shift"
        to="/attendance/reports"
        label="Current shift"
        value={attendanceMetrics.current_shift ?? "—"}
      />
    ),
  ].filter(Boolean);

  const paymentCards = [
    show("payments.collections_today") && paymentMetrics && (
      <MetricCard
        key="payments.collections_today"
        id="payments.collections_today"
        to="/payments/history"
        label="Collections today"
        value={formatMoney(paymentMetrics.currency_code, paymentMetrics.collections_today)}
      />
    ),
    show("payments.collections_mtd") && paymentMetrics && (
      <MetricCard
        key="payments.collections_mtd"
        id="payments.collections_mtd"
        to="/payments/history"
        label="Collections this month"
        value={formatMoney(paymentMetrics.currency_code, paymentMetrics.collections_this_month)}
      />
    ),
    show("payments.outstanding_total") && paymentMetrics && (
      <MetricCard
        key="payments.outstanding_total"
        id="payments.outstanding_total"
        to="/payments/dues"
        label="Outstanding total"
        value={formatMoney(paymentMetrics.currency_code, paymentMetrics.outstanding_total)}
        tone={dueTone(paymentMetrics.outstanding_total)}
      />
    ),
    show("payments.members_with_outstanding") && paymentMetrics && (
      <MetricCard
        key="payments.members_with_outstanding"
        id="payments.members_with_outstanding"
        to="/payments/dues"
        label="Members with outstanding"
        value={paymentMetrics.members_with_outstanding}
        tone={paymentMetrics.members_with_outstanding > 0 ? "warn" : undefined}
      />
    ),
    show("payments.due_soon") && paymentMetrics && (
      <MetricCard
        key="payments.due_soon"
        id="payments.due_soon"
        label="Fees due soon"
        value={
          (paymentMetrics.due_soon_members ?? 0) === 1
            ? "1 member"
            : `${paymentMetrics.due_soon_members ?? 0} members`
        }
        hint={
          (paymentMetrics.due_soon_members ?? 0) > 0
            ? `${formatMoney(paymentMetrics.currency_code, paymentMetrics.due_soon_outstanding ?? "0.00")} · due in ${paymentMetrics.due_soon_window_days ?? DUE_SOON_WINDOW_DAYS} days`
            : `No fees due in ${paymentMetrics.due_soon_window_days ?? DUE_SOON_WINDOW_DAYS} days`
        }
        tone={(paymentMetrics.due_soon_members ?? 0) > 0 ? "warn" : undefined}
        onClick={() => setDueSoonOpen(true)}
      />
    ),
  ].filter(Boolean);

  const financeCards = [
    show("finance.net_cash") && netCash != null && (
      <MetricCard
        key="finance.net_cash"
        id="finance.net_cash"
        to="/reports?tab=cash-flow"
        label="Net cash (MTD)"
        value={formatMoney(currency, netCash)}
        tone={moneyTone(netCash)}
      />
    ),
    show("finance.surplus") && surplus != null && (
      <MetricCard
        key="finance.surplus"
        id="finance.surplus"
        to="/reports?tab=earnings"
        label="Est. operating surplus (MTD)"
        value={formatMoney(currency, surplus)}
        tone={moneyTone(surplus)}
      />
    ),
    show("finance.inventory_value") && stockValue != null && (
      <MetricCard
        key="finance.inventory_value"
        id="finance.inventory_value"
        to="/reports?tab=inventory"
        label="Inventory value (now)"
        value={formatMoney(currency, stockValue)}
      />
    ),
    show("finance.expenses") && (
      <MetricCard
        key="finance.expenses"
        id="finance.expenses"
        to="/expenses"
        label="Expenses"
        value="Open"
        tone="action"
      />
    ),
  ].filter(Boolean);

  const memberCards =
    metrics &&
    MEMBER_METRIC_WIDGETS.filter((card) => show(card.id)).map((card) => (
      <MetricCard
        key={card.id}
        id={card.id}
        label={card.label}
        value={metrics[card.key]}
        to={card.filter ? `/members?membership_filter=${card.filter}` : undefined}
        staticCard={!card.filter}
      />
    ));

  const footerLinks: FooterLink[] = [
    ...(canViewAttendance
      ? [{ to: "/attendance", label: "Attendance", testId: "dashboard-footer-attendance" }]
      : []),
    ...(canViewPayments
      ? [
          { to: "/payments/dues", label: "Dues", testId: "dashboard-footer-dues" },
          {
            to: "/payments/history",
            label: "Payment history",
            testId: "dashboard-footer-payment-history",
          },
        ]
      : []),
    ...(canViewMembers
      ? [{ to: "/members", label: "Members", testId: "dashboard-footer-members" }]
      : []),
    ...(canViewReports
      ? [{ to: "/reports", label: "Reports", testId: "dashboard-footer-reports" }]
      : []),
    ...(canViewPlans
      ? [{ to: "/plans", label: "Plans", testId: "dashboard-footer-plans" }]
      : []),
  ];

  const showBilling = show("billing.subscription");
  const showAttendance = !loading && attendanceCards.length > 0;
  const showPayments = !loading && paymentCards.length > 0;
  const showFinance = !loading && financeCards.length > 0;
  const showMembers = !loading && Boolean(memberCards && memberCards.length > 0);
  const showMeta = show("workspace.meta");
  const showQuickLinks = status === "ready" && show("workspace.quick_links");
  const hasVisibleBody =
    showBilling ||
    showAttendance ||
    showPayments ||
    showFinance ||
    showMembers ||
    showMeta ||
    (showQuickLinks && footerLinks.length > 0);

  return (
    <section className="dashboard">
      <header className="dashboard__header">
        <div className="dashboard__header-copy">
          <h2 className="dashboard__page-title">Dashboard</h2>
          <p className="dashboard__intro">
            Welcome{profile?.user.full_name ? `, ${profile.user.full_name}` : ""}. Live metrics for{" "}
            <strong>{gym?.name ?? "your gym"}</strong>.
          </p>
        </div>
        <div className="dashboard__header-actions">
          <span className="dashboard__asof">As of {asOf}</span>
          <button
            type="button"
            className="button button--secondary button--sm"
            onClick={() => setCustomizeOpen(true)}
            data-testid="dashboard-customize"
          >
            Customize{hiddenCount ? ` · ${hiddenCount} hidden` : ""}
          </button>
        </div>
      </header>

      <div className="dashboard__meta-row">
        {showMeta ? (
          <dl className="dashboard__chips" data-testid="dashboard-workspace-meta">
            <div>
              <dt>Role</dt>
              <dd>{roleLabel(gym?.role)}</dd>
            </div>
            <div>
              <dt>Timezone</dt>
              <dd>{gym?.timezone ?? "—"}</dd>
            </div>
            <div>
              <dt>Currency</dt>
              <dd>{gym?.currency_code ?? "—"}</dd>
            </div>
          </dl>
        ) : (
          <span />
        )}
        <DashboardLiveClock timeZone={gymTimezone ?? "Asia/Kolkata"} />
      </div>

      {error && <p className="dashboard__error">{error}</p>}
      {loading && <p className="dashboard__muted">Loading metrics…</p>}

      {showBilling && (
        <Link
          className="dashboard__banner"
          to="/billing"
          data-testid="dashboard-metric-billing.subscription"
        >
          <span>
            <span className="dashboard__banner-kicker">Billing</span>
            <span className="dashboard__banner-title">Commercial subscription</span>
          </span>
          <span className="dashboard__banner-action">View summary</span>
        </Link>
      )}

      {showAttendance && (
        <MetricSection title="Attendance" testId="dashboard-attendance-metrics">
          {attendanceCards}
        </MetricSection>
      )}

      {showPayments && (
        <MetricSection title="Payments" testId="dashboard-payment-metrics">
          {paymentCards}
        </MetricSection>
      )}

      {showFinance && <MetricSection title="Finance">{financeCards}</MetricSection>}

      {showMembers && (
        <MetricSection title="Members" testId="dashboard-member-metrics">
          {memberCards}
        </MetricSection>
      )}

      {!loading && !hasVisibleBody && (
        <p className="dashboard__empty" data-testid="dashboard-empty-custom">
          No cards on this dashboard. Use Customize to add metrics back.
        </p>
      )}

      {showQuickLinks && <DashboardFooterLinks links={footerLinks} />}

      {dueSoonOpen && gymId && (
        <DashboardDueSoonModal
          gymId={gymId}
          gymName={gym?.name ?? "your gym"}
          currency={currency}
          timeZone={gymTimezone ?? "Asia/Kolkata"}
          windowDays={paymentMetrics?.due_soon_window_days ?? DUE_SOON_WINDOW_DAYS}
          onClose={() => setDueSoonOpen(false)}
        />
      )}

      {customizeOpen && (
        <DashboardCustomizeModal
          groups={customizeGroups}
          hiddenIds={hiddenIds}
          onApply={(nextHidden) => {
            setHidden(nextHidden);
            setCustomizeOpen(false);
          }}
          onClose={() => setCustomizeOpen(false)}
        />
      )}
    </section>
  );
}
