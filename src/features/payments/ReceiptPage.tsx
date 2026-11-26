import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { useAuth } from "../auth/useAuth";
import { ApiClientError } from "../../services/apiClient";
import { fetchPaymentReceipt } from "../../services/paymentService";
import type { PaymentReceipt } from "../../types/payments";

import "./ReceiptPage.scss";

function formatMoney(amount: string, currency: string) {
  return `${currency} ${amount}`;
}

function formatDateTime(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

export function ReceiptPage() {
  const { paymentId } = useParams<{ paymentId: string }>();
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
        <h2>Receipt</h2>
        <p className="receipt__empty">Receipt not found.</p>
      </section>
    );
  }

  return (
    <section className="receipt">
      <div className="receipt__toolbar no-print">
        <div>
          <h2>Payment receipt</h2>
          <p className="receipt__intro">Print-friendly view for counter copies.</p>
        </div>
        <div className="receipt__actions">
          <button
            type="button"
            className="receipt__print"
            disabled={!receipt}
            onClick={() => window.print()}
          >
            Print
          </button>
          {receipt?.member && (
            <Link className="receipt__link" to={`/members/${receipt.member.id}`}>
              Back to member
            </Link>
          )}
        </div>
      </div>

      {error && <p className="receipt__error no-print">{error}</p>}
      {loading && <p className="receipt__muted no-print">Loading…</p>}

      {!loading && receipt && (
        <article className="receipt__sheet" aria-label="Payment receipt">
          <header className="receipt__header">
            <div>
              <p className="receipt__eyebrow">JAZBA</p>
              <h3>{receipt.gym.name}</h3>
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
              <p>
                <span>Receipt</span>
                <strong>{receipt.receipt_number}</strong>
              </p>
              <p>
                <span>Status</span>
                <strong>{receipt.status}</strong>
              </p>
              <p>
                <span>Paid at</span>
                <strong>{formatDateTime(receipt.paid_at)}</strong>
              </p>
            </div>
          </header>

          <dl className="receipt__grid">
            <div>
              <dt>Member</dt>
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
            <div>
              <dt>Membership</dt>
              <dd>
                {receipt.membership
                  ? `${receipt.membership.plan_name} · ${receipt.membership.start_date} → ${receipt.membership.end_date}`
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
              <dt>Amount received</dt>
              <dd className="receipt__amount">
                {formatMoney(receipt.amount, receipt.currency_code)}
              </dd>
            </div>
            <div>
              <dt>Payment method</dt>
              <dd>{receipt.method}</dd>
            </div>
            <div>
              <dt>Balance due</dt>
              <dd>{formatMoney(receipt.balance_due, receipt.currency_code)}</dd>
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

          {receipt.note && (
            <p className="receipt__note">
              <span>Note</span>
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
