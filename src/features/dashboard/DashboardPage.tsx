import { useEffect, useState } from "react";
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
import type { MembershipFilter } from "../../types/members";

import { localDateInZone, monthStartInZone } from "../../lib/gymTime";

import "./DashboardPage.scss";

type MetricCard = {
  key: keyof MemberMetrics;
  label: string;
  filter?: MembershipFilter;
};

const METRIC_CARDS: MetricCard[] = [
  { key: "total_registered", label: "Registered" },
  { key: "active_members", label: "Active membership", filter: "active" },
  {
    key: "members_without_active_membership",
    label: "Without active membership",
    filter: "without_active_membership",
  },
  {
    key: "members_with_expired_membership",
    label: "Expired membership",
    filter: "expired",
  },
  {
    key: "upcoming_expirations",
    label: "Expiring in 7 days",
    filter: "upcoming_expiration",
  },
  { key: "new_members_this_month", label: "New this month" },
];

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

function DashboardFooterLinks({ links }: { links: FooterLink[] }) {
  if (links.length === 0) return null;
  return (
    <p className="dashboard__note" data-testid="dashboard-footer-links">
      Open{" "}
      {links.map((link, index) => {
        const separator =
          links.length === 1
            ? ""
            : index === links.length - 1
              ? ", or "
              : index === 0
                ? ""
                : ", ";
        return (
          <span key={link.to}>
            {separator}
            <Link to={link.to} data-testid={link.testId}>
              {link.label}
            </Link>
          </span>
        );
      })}
      .
    </p>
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

  return (
    <section className="dashboard">
      <h2>Dashboard</h2>
      <p className="dashboard__intro">
        Welcome{profile?.user.full_name ? `, ${profile.user.full_name}` : ""}. Metrics for{" "}
        {gym?.name ?? "your gym"} as of {asOf}.
      </p>

      {error && <p className="dashboard__error">{error}</p>}
      {loading && <p className="dashboard__muted">Loading metrics…</p>}

      {isOwner && gymId && (
        <div className="dashboard__metrics">
          <Link className="dashboard__metric" to="/billing">
            <span className="dashboard__metric-label">Subscription billing</span>
            <span className="dashboard__metric-value">View summary</span>
          </Link>
        </div>
      )}

      {!loading && canViewAttendance && attendanceMetrics && (
        <div className="dashboard__metrics" data-testid="dashboard-attendance-metrics">
          <Link className="dashboard__metric" to="/attendance">
            <span className="dashboard__metric-label">Visitors today</span>
            <span className="dashboard__metric-value">
              {attendanceMetrics.distinct_visitors}
            </span>
          </Link>
          <Link className="dashboard__metric" to="/attendance">
            <span className="dashboard__metric-label">Currently inside</span>
            <span className="dashboard__metric-value">
              {attendanceMetrics.currently_inside}
            </span>
          </Link>
          <Link className="dashboard__metric" to="/attendance">
            <span className="dashboard__metric-label">Punches today</span>
            <span className="dashboard__metric-value">{attendanceMetrics.total_punches}</span>
          </Link>
          <Link className="dashboard__metric" to="/attendance/reports">
            <span className="dashboard__metric-label">Current shift</span>
            <span className="dashboard__metric-value">
              {attendanceMetrics.current_shift ?? "—"}
            </span>
          </Link>
        </div>
      )}

      {!loading && canViewPayments && paymentMetrics && (
        <div className="dashboard__metrics" data-testid="dashboard-payment-metrics">
          <Link className="dashboard__metric" to="/payments/history">
            <span className="dashboard__metric-label">Collections today</span>
            <span className="dashboard__metric-value">
              {paymentMetrics.currency_code} {paymentMetrics.collections_today}
            </span>
          </Link>
          <Link className="dashboard__metric" to="/payments/history">
            <span className="dashboard__metric-label">Collections this month</span>
            <span className="dashboard__metric-value">
              {paymentMetrics.currency_code} {paymentMetrics.collections_this_month}
            </span>
          </Link>
          <Link className="dashboard__metric" to="/payments/dues">
            <span className="dashboard__metric-label">Outstanding total</span>
            <span className="dashboard__metric-value">
              {paymentMetrics.currency_code} {paymentMetrics.outstanding_total}
            </span>
          </Link>
          <Link className="dashboard__metric" to="/payments/dues">
            <span className="dashboard__metric-label">Members with outstanding</span>
            <span className="dashboard__metric-value">
              {paymentMetrics.members_with_outstanding}
            </span>
          </Link>
        </div>
      )}

      {!loading && (canCash || canEarnings || canInventory || canExpenses) && (
        <div className="dashboard__metrics">
          {canCash && netCash != null && (
            <Link className="dashboard__metric" to="/reports?tab=cash-flow">
              <span className="dashboard__metric-label">Net cash (MTD)</span>
              <span className="dashboard__metric-value">
                {gym?.currency_code ?? "INR"} {netCash}
              </span>
            </Link>
          )}
          {canEarnings && surplus != null && (
            <Link className="dashboard__metric" to="/reports?tab=earnings">
              <span className="dashboard__metric-label">Est. operating surplus (MTD)</span>
              <span className="dashboard__metric-value">
                {gym?.currency_code ?? "INR"} {surplus}
              </span>
            </Link>
          )}
          {canInventory && stockValue != null && (
            <Link className="dashboard__metric" to="/reports?tab=inventory">
              <span className="dashboard__metric-label">Inventory value (now)</span>
              <span className="dashboard__metric-value">
                {gym?.currency_code ?? "INR"} {stockValue}
              </span>
            </Link>
          )}
          {canExpenses && (
            <Link className="dashboard__metric" to="/expenses">
              <span className="dashboard__metric-label">Expenses</span>
              <span className="dashboard__metric-value">Open</span>
            </Link>
          )}
        </div>
      )}

      {!loading && canViewMembers && metrics && (
        <div className="dashboard__metrics" data-testid="dashboard-member-metrics">
          {METRIC_CARDS.map((card) => {
            const value = metrics[card.key];
            const content = (
              <>
                <span className="dashboard__metric-label">{card.label}</span>
                <span className="dashboard__metric-value">{value}</span>
              </>
            );
            if (card.filter) {
              return (
                <Link
                  key={card.key}
                  className="dashboard__metric"
                  to={`/members?membership_filter=${card.filter}`}
                >
                  {content}
                </Link>
              );
            }
            return (
              <div key={card.key} className="dashboard__metric dashboard__metric--static">
                {content}
              </div>
            );
          })}
        </div>
      )}

      <dl className="dashboard__grid">
        <div>
          <dt>Role</dt>
          <dd>{gym?.role ?? "—"}</dd>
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

      {status === "ready" && (
        <DashboardFooterLinks
          links={[
            ...(canViewAttendance
              ? [
                  {
                    to: "/attendance",
                    label: "Attendance",
                    testId: "dashboard-footer-attendance",
                  },
                ]
              : []),
            ...(canViewPayments
              ? [
                  {
                    to: "/payments/dues",
                    label: "Dues",
                    testId: "dashboard-footer-dues",
                  },
                  {
                    to: "/payments/history",
                    label: "Payment history",
                    testId: "dashboard-footer-payment-history",
                  },
                ]
              : []),
            ...(canViewMembers
              ? [
                  {
                    to: "/members",
                    label: "Members",
                    testId: "dashboard-footer-members",
                  },
                ]
              : []),
            ...(canViewReports
              ? [
                  {
                    to: "/reports",
                    label: "Reports",
                    testId: "dashboard-footer-reports",
                  },
                ]
              : []),
            ...(canViewPlans
              ? [
                  {
                    to: "/plans",
                    label: "Plans",
                    testId: "dashboard-footer-plans",
                  },
                ]
              : []),
          ]}
        />
      )}
    </section>
  );
}
