import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";

import { useAuth } from "../auth/useAuth";
import { ApiClientError } from "../../services/apiClient";
import { fetchPaymentReceipt } from "../../services/paymentService";
import type { PaymentReceipt } from "../../types/payments";

import "./ReceiptPage.scss";

type ReceiptLocationState = {
  from?: "history" | "member";
  memberId?: string;
};

function formatMoney(amount: string, currency: string) {
  return `${currency} ${amount}`;
}

function formatDateTime(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

function statusClass(status: string) {
  const normalized = status.toLowerCase();
  if (normalized === "recorded" || normalized === "paid") {
    return "receipt__status receipt__status--ok";
  }
  if (normalized === "reversed" || normalized === "failed") {
    return "receipt__status receipt__status--danger";
  }
  return "receipt__status";
}

function titleCase(value: string) {
  if (!value) return "—";
  return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
}

export function ReceiptPage() {
  const { paymentId } = useParams<{ paymentId: string }>();
  const location = useLocation();
  const locationState = (location.state as ReceiptLocationState | null) ?? null;
  const { profile } = useAuth();
  const gymId = profile?.current_gym?.id;

  const [receipt, setReceipt] = useState<PaymentReceipt | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!gymId || !paymentId) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    fetchPaymentReceipt(gymId, paymentId, controller.signal)
      .then((response) => setReceipt(response.data))
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(
          err instanceof ApiClientError
            ? err.message
            : err instanceof Error
              ? err.message
              : "Unable to load receipt.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [gymId, paymentId]);

  if (!gymId || !paymentId) {
    return (
      <section className="receipt">
        <h2 className="receipt__page-title">Receipt</h2>
        <p className="receipt__empty">Receipt not found.</p>
      </section>
    );
  }

  const fromHistory = locationState?.from === "history";
  const memberId = locationState?.memberId ?? receipt?.member?.id;
  const backTo = fromHistory
    ? { to: "/payments/history", label: "Back to history" }
    : memberId
      ? { to: `/members/${memberId}`, label: "Back to member" }
      : { to: "/payments/history", label: "Back to history" };

  return (
    <section className="receipt">
      <Link className="receipt__back no-print" to={backTo.to}>
        <span aria-hidden="true">←</span> {backTo.label}
      </Link>

      <div className="receipt__toolbar no-print">
        <div>
          <h2 className="receipt__page-title">Payment receipt</h2>
          <p className="receipt__intro">Print-friendly view for counter copies.</p>
        </div>
        <div className="receipt__actions">
          <button
            type="button"
            className="button button--sm"
            disabled={!receipt}
            onClick={() => window.print()}
          >
            Print
          </button>
        </div>
      </div>

      {error && <p className="receipt__error no-print">{error}</p>}
      {loading && <p className="receipt__muted no-print">Loading…</p>}

      {!loading && receipt && (
        <article className="receipt__sheet" aria-label="Payment receipt">
          <header className="receipt__header">
            <div className="receipt__brand">
              <p className="receipt__eyebrow">JAZBA</p>
              <h3 className="receipt__gym-name">{receipt.gym.name}</h3>
              <p className="receipt__contact">
                {[receipt.gym.address_line, receipt.gym.city, receipt.gym.state, receipt.gym.pin_code]
                  .filter(Boolean)
                  .join(", ") || "—"}
              </p>
              <p className="receipt__contact">
                {[receipt.gym.phone, receipt.gym.email].filter(Boolean).join(" · ") || "—"}
              </p>
            </div>

            <div className="receipt__meta">
              <div className="receipt__meta-row">
                <span className="receipt__label">Receipt</span>
                <strong className="receipt__meta-value">{receipt.receipt_number}</strong>
              </div>
              <div className="receipt__meta-row">
                <span className="receipt__label">Status</span>
                <span className={statusClass(receipt.status)}>{titleCase(receipt.status)}</span>
              </div>
              <div className="receipt__meta-row">
                <span className="receipt__label">Paid at</span>
                <strong className="receipt__meta-value">{formatDateTime(receipt.paid_at)}</strong>
              </div>
            </div>
          </header>

          <div className="receipt__amount-banner">
            <div>
              <p className="receipt__label">Amount received</p>
              <p className="receipt__amount">{formatMoney(receipt.amount, receipt.currency_code)}</p>
            </div>
            <div className="receipt__amount-side">
              <p className="receipt__label">Method</p>
              <p className="receipt__amount-side-value">{titleCase(receipt.method)}</p>
              <p className="receipt__label">Balance due</p>
              <p className="receipt__amount-side-value">
                {formatMoney(receipt.balance_due, receipt.currency_code)}
              </p>
            </div>
          </div>

          <div className="receipt__sections">
            <section className="receipt__card">
              <h4 className="receipt__section-title">Member</h4>
              <dl className="receipt__kv">
                <div>
                  <dt>Name</dt>
                  <dd>
                    {receipt.member
                      ? `${receipt.member.full_name} (${receipt.member.member_code})`
                      : "—"}
                  </dd>
                </div>
                <div>
                  <dt>Phone</dt>
                  <dd>{receipt.member?.phone ?? "—"}</dd>
                </div>
              </dl>
            </section>

            <section className="receipt__card">
              <h4 className="receipt__section-title">Membership</h4>
              <dl className="receipt__kv">
                <div>
                  <dt>Plan</dt>
                  <dd>{receipt.membership?.plan_name ?? "—"}</dd>
                </div>
                <div>
                  <dt>Period</dt>
                  <dd>
                    {receipt.membership
                      ? `${receipt.membership.start_date} → ${receipt.membership.end_date}`
                      : "—"}
                  </dd>
                </div>
                <div>
                  <dt>Agreed price</dt>
                  <dd>
                    {receipt.membership
                      ? formatMoney(receipt.membership.agreed_price, receipt.currency_code)
                      : "—"}
                  </dd>
                </div>
                <div>
                  <dt>Generated by</dt>
                  <dd>
                    {receipt.generated_by.full_name ||
                      receipt.generated_by.email ||
                      receipt.generated_by.user_id ||
                      "—"}
                  </dd>
                </div>
              </dl>
            </section>
          </div>

          {receipt.note && (
            <p className="receipt__note">
              <span className="receipt__label">Note</span>
              {receipt.note}
            </p>
          )}

          {receipt.reversal && (
            <p className="receipt__reversal">
              Reversed {formatDateTime(receipt.reversal.reversed_at)} — {receipt.reversal.reason}
            </p>
          )}
        </article>
      )}
    </section>
  );
}
