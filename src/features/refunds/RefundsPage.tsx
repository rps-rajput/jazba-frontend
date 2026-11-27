import { useEffect, useState } from "react";
import type { FormEvent } from "react";

import { formatDateInZone } from "../../lib/gymTime";
import { useAuth } from "../auth/useAuth";
import { useModuleEnabled, usePermission } from "../auth/usePermission";
import { ApiClientError } from "../../services/apiClient";
import { listRefunds, recordRefund, voidRefund } from "../../services/refundService";
import type { MembershipRefund, PaymentMethod } from "../../types/refunds";
import { REFUND_PAYMENT_METHODS } from "../../types/refunds";

import "../expenses/ExpensesPage.scss";

export function RefundsPage() {
  const { profile } = useAuth();
  const gymId = profile?.current_gym?.id;
  const gymTimezone = profile?.current_gym?.timezone ?? "Asia/Kolkata";
  const canView = usePermission("refunds.view");
  const canRecord = usePermission("refunds.record");
  const canVoid = usePermission("refunds.void");
  const moduleOn = useModuleEnabled("expenses");

  const [items, setItems] = useState<MembershipRefund[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(gymId));
  const [membershipId, setMembershipId] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [reason, setReason] = useState("");
  const [refundDate, setRefundDate] = useState("");
  const [busy, setBusy] = useState(false);

  function load(signal?: AbortSignal) {
    if (!gymId) return Promise.resolve();
    return listRefunds(gymId, {}, signal).then((response) =>
      setItems(response.data.items),
    );
  }

  useEffect(() => {
    if (!gymId || !canView || !moduleOn) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    load(controller.signal)
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(
          err instanceof ApiClientError
            ? err.message
            : err instanceof Error
              ? err.message
              : "Unable to load refunds.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [gymId, canView, moduleOn]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!gymId || !canRecord) return;
    setBusy(true);
    setError(null);
    try {
      await recordRefund(gymId, {
        membership_id: membershipId.trim(),
        amount: amount.trim(),
        method,
        reason: reason.trim(),
        refund_date: refundDate,
        idempotency_key: crypto.randomUUID(),
      });
      setAmount("");
      setReason("");
      await load();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to record refund.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function onVoid(item: MembershipRefund) {
    if (!gymId || !canVoid) return;
    const voidReason = window.prompt("Reason to void this refund?");
    if (voidReason === null || !voidReason.trim()) return;
    setError(null);
    try {
      await voidRefund(gymId, item.id, {
        reason: voidReason.trim(),
        idempotency_key: crypto.randomUUID(),
      });
      await load();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to void refund.",
      );
    }
  }

  if (!gymId || !moduleOn || !canView) {
    return (
      <section className="expenses">
        <h2>Membership refunds</h2>
        <p className="expenses__empty">You do not have access to refunds.</p>
      </section>
    );
  }

  return (
    <section className="expenses">
      <h2>Membership refunds</h2>
      <p className="expenses__intro">
        Cash returned to members. Distinct from payment reversals. Does not reopen dues.
      </p>
      {error && <p className="expenses__error" role="alert">{error}</p>}

      {canRecord && (
        <form className="expenses__form" onSubmit={onSubmit}>
          <label className="expenses__field">
            <span>Membership id</span>
            <input
              required
              value={membershipId}
              onChange={(e) => setMembershipId(e.target.value)}
            />
          </label>
          <label className="expenses__field">
            <span>Amount (₹)</span>
            <input required value={amount} onChange={(e) => setAmount(e.target.value)} />
          </label>
          <label className="expenses__field">
            <span>Refund date</span>
            <input
              required
              type="date"
              value={refundDate}
              onChange={(e) => setRefundDate(e.target.value)}
            />
          </label>
          <label className="expenses__field">
            <span>Method</span>
            <select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
              {REFUND_PAYMENT_METHODS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label className="expenses__field">
            <span>Reason</span>
            <input required value={reason} onChange={(e) => setReason(e.target.value)} />
          </label>
          <button className="button" type="submit" disabled={busy}>
            {busy ? "Saving…" : "Record refund"}
          </button>
        </form>
      )}

      {loading ? (
        <p className="expenses__muted">Loading…</p>
      ) : items.length === 0 ? (
        <p className="expenses__empty">No refunds yet.</p>
      ) : (
        <table className="expenses__table">
          <thead>
            <tr>
              <th>When</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Reason</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td>{item.refunded_at ? formatDateInZone(item.refunded_at, gymTimezone) : "—"}</td>
                <td>₹{item.amount}</td>
                <td>{item.status}</td>
                <td>{item.reason}</td>
                <td>
                  {item.status === "active" && canVoid && (
                    <button
                      type="button"
                      className="button button--ghost"
                      onClick={() => onVoid(item)}
                    >
                      Void
                    </button>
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
