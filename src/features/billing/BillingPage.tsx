import { useEffect, useState } from "react";
import { Link, NavLink, useSearchParams } from "react-router-dom";

import { useAuth } from "../auth/useAuth";
import { formatDateInZone } from "../../lib/gymTime";
import { ApiClientError } from "../../services/apiClient";
import {
  fetchBillingSummary,
  listBillingInvoices,
  listBillingPayments,
} from "../../services/billingService";
import type {
  OwnerBillingSummary,
  OwnerInvoice,
  OwnerPayment,
} from "../../types/billing";

import {
  formatMoney,
  titleBillingInterval,
  titleCommercialStatus,
  titleInvoicePaymentStatus,
  titleMemberCountBasis,
} from "./billingDisplay";

import "./BillingPage.scss";

type Tab = "invoices" | "payments";

export function BillingPage() {
  const { profile } = useAuth();
  const gym = profile?.current_gym;
  const gymId = gym?.id;
  const timezone = gym?.timezone ?? "Asia/Kolkata";
  const isOwner = gym?.role === "GYM_OWNER";
  const [searchParams, setSearchParams] = useSearchParams();
  const tab: Tab = searchParams.get("tab") === "payments" ? "payments" : "invoices";

  const [summary, setSummary] = useState<OwnerBillingSummary | null>(null);
  const [invoices, setInvoices] = useState<OwnerInvoice[]>([]);
  const [payments, setPayments] = useState<OwnerPayment[]>([]);
  const [loading, setLoading] = useState(Boolean(gymId));
  const [error, setError] = useState<string | null>(null);

  function load(signal?: AbortSignal) {
    if (!gymId) return Promise.resolve();
    return Promise.all([
      fetchBillingSummary(gymId, signal),
      listBillingInvoices(gymId, signal),
      listBillingPayments(gymId, signal),
    ]).then(([summaryRes, invoicesRes, paymentsRes]) => {
      setSummary(summaryRes.data);
      setInvoices(invoicesRes.data.items);
      setPayments(paymentsRes.data.items);
    });
  }

  useEffect(() => {
    if (!gymId || !isOwner) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    load(controller.signal)
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(
          err instanceof ApiClientError
            ? err.message
            : err instanceof Error
              ? err.message
              : "Unable to load billing.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [gymId, isOwner]);

  if (!gymId) {
    return (
      <section className="billing">
        <h2>Billing</h2>
        <p className="billing__empty">No gym is selected.</p>
      </section>
    );
  }

  if (!isOwner) {
    return (
      <section className="billing">
        <h2>Billing</h2>
        <p className="billing__empty">Gym owner access is required to view subscription billing.</p>
      </section>
    );
  }

  const sub = summary?.subscription ?? null;
  const latest = summary?.latest_invoice ?? null;
  const currency = latest?.currency_code ?? gym.currency_code ?? "INR";

  return (
    <section className="billing">
      <div className="billing__toolbar">
        <div>
          <h2>Subscription billing</h2>
          <p className="billing__intro">
            Commercial subscription status and invoices for {gym.name}. Operational gym status
            is separate from commercial status.
          </p>
        </div>
        {error && (
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setError(null);
              load()
                .catch((err: unknown) => {
                  setError(
                    err instanceof ApiClientError
                      ? err.message
                      : err instanceof Error
                        ? err.message
                        : "Unable to load billing.",
                  );
                })
                .finally(() => setLoading(false));
            }}
          >
            Retry
          </button>
        )}
      </div>

      {error && <p className="billing__error">{error}</p>}
      {loading && <p className="billing__muted">Loading billing…</p>}

      {!loading && summary && (
        <div className="billing__card" aria-labelledby="billing-summary-heading">
          <h3 id="billing-summary-heading">Summary</h3>
          <div className="billing__grid">
            <div>
              <span className="billing__label">Commercial status</span>
              <span className="billing__value">
                {titleCommercialStatus(sub?.status)}
              </span>
            </div>
            <div>
              <span className="billing__label">Operational status</span>
              <span className="billing__value">{summary.operational_status}</span>
            </div>
            <div>
              <span className="billing__label">Current plan</span>
              <span className="billing__value">
                {sub?.subscription_plan_name ?? "—"}
              </span>
            </div>
            <div>
              <span className="billing__label">Billing interval</span>
              <span className="billing__value">
                {titleBillingInterval(sub?.billing_interval)}
              </span>
            </div>
            <div>
              <span className="billing__label">Live active members</span>
              <span className="billing__value">
                {summary.live_active_member_count}
              </span>
            </div>
            <div>
              <span className="billing__label">Live count as of</span>
              <span className="billing__value">
                {summary.live_active_member_as_of_date}
              </span>
            </div>
            <div>
              <span className="billing__label">Current period</span>
              <span className="billing__value">
                {sub?.current_period_start_date && sub.current_period_end_date
                  ? `${sub.current_period_start_date} → ${sub.current_period_end_date}`
                  : "—"}
                {sub?.paid_period_expired ? (
                  <span className="billing__badge billing__badge--warn"> Paid period ended</span>
                ) : null}
              </span>
            </div>
            <div>
              <span className="billing__label">Trial</span>
              <span className="billing__value">
                {sub?.trial_started_at
                  ? `${formatDateInZone(sub.trial_started_at, timezone)} → ${
                      sub.trial_ends_at
                        ? formatDateInZone(sub.trial_ends_at, timezone)
                        : "—"
                    }`
                  : "—"}
                {sub?.trial_expired ? (
                  <span className="billing__badge billing__badge--warn"> Trial ended</span>
                ) : null}
              </span>
            </div>
            <div>
              <span className="billing__label">Scheduled next plan</span>
              <span className="billing__value">
                {sub?.next_subscription_plan_name
                  ? `${sub.next_subscription_plan_name} (${titleBillingInterval(
                      sub.next_billing_interval,
                    )}) from ${sub.next_assignment_effective_from ?? "—"}`
                  : "None"}
              </span>
            </div>
            <div>
              <span className="billing__label">Latest invoice payment</span>
              <span className="billing__value">
                {latest
                  ? `${titleInvoicePaymentStatus(latest.status)} · outstanding ${formatMoney(
                      latest.currency_code,
                      latest.outstanding_amount,
                    )}`
                  : "No invoices yet"}
                {latest?.overdue ? (
                  <span className="billing__badge billing__badge--warn"> Invoice overdue</span>
                ) : null}
              </span>
            </div>
          </div>
          <p className="billing__note">
            Trial end, paid-period end, invoice overdue, and operational gym status are
            independent visibility signals. They do not block access, change operational
            status, or start a grace period.
          </p>
          {!sub && (
            <p className="billing__note">
              No commercial subscription is assigned yet. Contact platform support if you
              expect one.
            </p>
          )}
        </div>
      )}

      <nav className="billing__tabs" aria-label="Billing history">
        <NavLink
          to="/billing"
          end
          className={() => (tab === "invoices" ? "is-active" : undefined)}
          onClick={(event) => {
            event.preventDefault();
            setSearchParams({});
          }}
        >
          Invoices
        </NavLink>
        <NavLink
          to="/billing?tab=payments"
          className={() => (tab === "payments" ? "is-active" : undefined)}
          onClick={(event) => {
            event.preventDefault();
            setSearchParams({ tab: "payments" });
          }}
        >
          Payments
        </NavLink>
      </nav>

      {!loading && tab === "invoices" && (
        <div className="billing__card">
          <h3>Invoice history</h3>
          {invoices.length === 0 ? (
            <p className="billing__empty">No subscription invoices yet.</p>
          ) : (
            <div className="billing__table-wrap">
              <table className="billing__table">
                <thead>
                  <tr>
                    <th scope="col">Invoice</th>
                    <th scope="col">Period</th>
                    <th scope="col">Members used</th>
                    <th scope="col">Total</th>
                    <th scope="col">Payment status</th>
                    <th scope="col">Due</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.map((invoice) => (
                    <tr key={invoice.id}>
                      <td>
                        <Link to={`/billing/invoices/${invoice.id}`}>
                          {invoice.invoice_number}
                        </Link>
                      </td>
                      <td>
                        {invoice.period_start_date} → {invoice.period_end_date}
                      </td>
                      <td>
                        {invoice.member_count_value}
                        <div className="billing__muted">
                          {titleMemberCountBasis(invoice.member_count_basis)}
                        </div>
                      </td>
                      <td>
                        {formatMoney(invoice.currency_code, invoice.total_amount)}
                      </td>
                      <td>
                        <span
                          className={`billing__badge${
                            invoice.status === "paid"
                              ? " billing__badge--ok"
                              : invoice.overdue
                                ? " billing__badge--warn"
                                : ""
                          }`}
                        >
                          {titleInvoicePaymentStatus(invoice.status)}
                          {invoice.overdue ? " · Overdue" : ""}
                        </span>
                      </td>
                      <td>{invoice.due_date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="billing__note">
            Invoice member counts are historical. Live active members above are current and
            separate.
          </p>
        </div>
      )}

      {!loading && tab === "payments" && (
        <div className="billing__card">
          <h3>Recorded payments</h3>
          {payments.length === 0 ? (
            <p className="billing__empty">No subscription payments recorded yet.</p>
          ) : (
            <div className="billing__table-wrap">
              <table className="billing__table">
                <thead>
                  <tr>
                    <th scope="col">Paid at</th>
                    <th scope="col">Amount</th>
                    <th scope="col">Invoice</th>
                    <th scope="col">Reference</th>
                    <th scope="col">Note</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((payment) => {
                    const invoice = invoices.find((row) => row.id === payment.invoice_id);
                    return (
                      <tr key={payment.id}>
                        <td>{formatDateInZone(payment.paid_at, timezone)}</td>
                        <td>
                          {formatMoney(payment.currency_code || currency, payment.amount)}
                        </td>
                        <td>
                          <Link to={`/billing/invoices/${payment.invoice_id}`}>
                            {invoice?.invoice_number ?? payment.invoice_id.slice(0, 8)}
                          </Link>
                        </td>
                        <td>{payment.reference ?? "—"}</td>
                        <td>{payment.note ?? "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
