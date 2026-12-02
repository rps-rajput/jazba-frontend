import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { authorizationErrorMessage } from "../auth/authorizationMessage";
import { useAuth } from "../auth/useAuth";
import { listPayments } from "../../services/paymentService";
import type { Payment } from "../../types/payments";
import { PaymentsTabs } from "./PaymentsTabs";
import { ReversePaymentDialog } from "./ReversePaymentDialog";

import "./PaymentsPage.scss";

function statusClass(status: string) {
  const normalized = status.toLowerCase();
  if (normalized === "recorded") return "payments__status payments__status--recorded";
  if (normalized === "reversed") return "payments__status payments__status--reversed";
  return "payments__status";
}

export function PaymentsHistoryPage() {
  const { profile } = useAuth();
  const gymId = profile?.current_gym?.id;
  const isOwner = profile?.current_gym?.role === "GYM_OWNER";
  const [items, setItems] = useState<Payment[]>([]);
  const [status, setStatus] = useState("");
  const [method, setMethod] = useState("");
  const [loading, setLoading] = useState(Boolean(gymId));
  const [error, setError] = useState<string | null>(null);
  const [reversing, setReversing] = useState<Payment | null>(null);

  function load(signal?: AbortSignal) {
    if (!gymId) return Promise.resolve();
    return listPayments(
      gymId,
      {
        status: status || undefined,
        method: method || undefined,
        pageSize: 50,
      },
      signal,
    ).then((response) => setItems(response.data.items));
  }

  useEffect(() => {
    if (!gymId) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    load(controller.signal)
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(authorizationErrorMessage(err, "Unable to load payments."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [gymId, status, method]);

  if (!gymId) {
    return (
      <section className="payments">
        <h2>Payment history</h2>
        <p className="payments__empty">No gym is selected.</p>
      </section>
    );
  }

  return (
    <section className="payments">
      <PaymentsTabs />
      <header className="payments__hero">
        <div>
          <h2>Payment history</h2>
          <p className="payments__intro">All recorded and reversed payments for this gym.</p>
        </div>
      </header>

      <div className="payments__toolbar">
        <div className="payments__filters">
          <div className="payments__field">
            <label htmlFor="pay-status">Status</label>
            <select
              id="pay-status"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option value="">All</option>
              <option value="recorded">Recorded</option>
              <option value="reversed">Reversed</option>
            </select>
          </div>
          <div className="payments__field">
            <label htmlFor="pay-method">Method</label>
            <select
              id="pay-method"
              value={method}
              onChange={(event) => setMethod(event.target.value)}
            >
              <option value="">All</option>
              <option value="cash">Cash</option>
              <option value="upi">UPI</option>
              <option value="card">Card</option>
              <option value="bank_transfer">Bank transfer</option>
              <option value="other">Other</option>
            </select>
          </div>
        </div>
      </div>

      {error && <p className="payments__error">{error}</p>}
      {loading && <p className="payments__muted">Loading…</p>}
      {!loading && items.length === 0 && (
        <p className="payments__empty">No payments match these filters.</p>
      )}
      {!loading && items.length > 0 && (
        <div className="payments__table-wrap payments__table-wrap--sticky">
          <table className="payments__table">
            <thead>
              <tr>
                <th>Receipt</th>
                <th>Paid at</th>
                <th>Amount</th>
                <th>Method</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((payment) => (
                <tr key={payment.id}>
                  <td>{payment.receipt_number}</td>
                  <td>
                    {payment.paid_at ? new Date(payment.paid_at).toLocaleString() : "—"}
                  </td>
                  <td className="payments__amount">{payment.amount}</td>
                  <td>{payment.method}</td>
                  <td>
                    <span className={statusClass(payment.status)}>{payment.status}</span>
                  </td>
                  <td>
                    <div className="payments__row-actions">
                      <Link
                        className="payments__link"
                        to={`/payments/${payment.id}/receipt`}
                        state={{ from: "history" }}
                      >
                        Receipt
                      </Link>
                      <Link
                        className="payments__link"
                        to={`/members/${payment.member_id}`}
                        state={{ from: "history" }}
                      >
                        Member
                      </Link>
                      {isOwner && payment.status === "recorded" && (
                        <button
                          type="button"
                          className="payments__reverse-link"
                          onClick={() => setReversing(payment)}
                        >
                          Reverse
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {reversing && isOwner && (
        <ReversePaymentDialog
          gymId={gymId}
          payment={reversing}
          onClose={() => setReversing(null)}
          onReversed={() => {
            void load().catch((err: unknown) => {
              setError(authorizationErrorMessage(err, "Unable to refresh payments."));
            });
          }}
        />
      )}
    </section>
  );
}
