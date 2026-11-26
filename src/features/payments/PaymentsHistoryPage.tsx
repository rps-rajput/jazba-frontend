import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";

import { useAuth } from "../auth/useAuth";
import { ApiClientError } from "../../services/apiClient";
import { listPayments, reversePayment } from "../../services/paymentService";
import type { Payment } from "../../types/payments";

import "./PaymentsPage.scss";

export function PaymentsHistoryPage() {
  const { profile } = useAuth();
  const gymId = profile?.current_gym?.id;
  const isOwner = profile?.current_gym?.role === "GYM_OWNER";
  const [items, setItems] = useState<Payment[]>([]);
  const [status, setStatus] = useState("");
  const [method, setMethod] = useState("");
  const [loading, setLoading] = useState(Boolean(gymId));
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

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
        setError(
          err instanceof ApiClientError
            ? err.message
            : err instanceof Error
              ? err.message
              : "Unable to load payments.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [gymId, status, method]);

  async function onReverse(payment: Payment) {
    if (!gymId || !isOwner) return;
    const reason = window.prompt("Reason for full reversal?");
    if (reason === null) return;
    if (!reason.trim()) {
      setError("A non-empty reason is required to reverse a payment.");
      return;
    }
    setBusyId(payment.id);
    setError(null);
    try {
      await reversePayment(gymId, payment.id, reason.trim());
      await load();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to reverse payment.",
      );
    } finally {
      setBusyId(null);
    }
  }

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
      <nav className="payments__tabs" aria-label="Payments">
        <NavLink to="/payments/dues" className={({ isActive }) => (isActive ? "is-active" : undefined)}>
          Dues
        </NavLink>
        <NavLink
          to="/payments/history"
          className={({ isActive }) => (isActive ? "is-active" : undefined)}
        >
          History
        </NavLink>
      </nav>
      <h2>Payment history</h2>
      <p className="payments__intro">All recorded and reversed payments for this gym.</p>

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
        <table className="payments__table">
          <thead>
            <tr>
              <th>Receipt</th>
              <th>Paid at</th>
              <th>Amount</th>
              <th>Method</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {items.map((payment) => (
              <tr key={payment.id}>
                <td>{payment.receipt_number}</td>
                <td>
                  {payment.paid_at ? new Date(payment.paid_at).toLocaleString() : "—"}
                </td>
                <td>{payment.amount}</td>
                <td>{payment.method}</td>
                <td>{payment.status}</td>
                <td>
                  <Link className="payments__link" to={`/payments/${payment.id}/receipt`}>
                    Receipt
                  </Link>
                  {" · "}
                  <Link className="payments__link" to={`/members/${payment.member_id}`}>
                    Member
                  </Link>
                  {isOwner && payment.status === "recorded" && (
                    <>
                      {" · "}
                      <button
                        type="button"
                        className="payments__button payments__button--ghost"
                        disabled={busyId === payment.id}
                        onClick={() => onReverse(payment)}
                      >
                        Reverse
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
