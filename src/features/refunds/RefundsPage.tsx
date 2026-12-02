import { useEffect, useState } from "react";
import type { FormEvent } from "react";

import { Modal } from "../../components/Modal";
import { formatDateInZone } from "../../lib/gymTime";
import { useIsPhone } from "../../lib/useIsPhone";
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
  const isPhone = useIsPhone();
  const canVoid = usePermission("refunds.void");
  const moduleOn = useModuleEnabled("expenses");

  const [items, setItems] = useState<MembershipRefund[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(gymId));
  const [showRecord, setShowRecord] = useState(false);
  const [membershipId, setMembershipId] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [reason, setReason] = useState("");
  const [refundDate, setRefundDate] = useState("");
  const [busy, setBusy] = useState(false);
  const [voiding, setVoiding] = useState<MembershipRefund | null>(null);
  const [voidReason, setVoidReason] = useState("");

  function load(signal?: AbortSignal) {
    if (!gymId) return Promise.resolve();
    return listRefunds(gymId, {}, signal).then((response) => setItems(response.data.items));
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
      setMembershipId("");
      setRefundDate("");
      setShowRecord(false);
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

  async function onVoid(event: FormEvent) {
    event.preventDefault();
    if (!gymId || !canVoid || !voiding) return;
    if (!voidReason.trim()) {
      setError("A non-empty reason is required to void this refund.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await voidRefund(gymId, voiding.id, {
        reason: voidReason.trim(),
        idempotency_key: crypto.randomUUID(),
      });
      setVoiding(null);
      setVoidReason("");
      await load();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to void refund.",
      );
    } finally {
      setBusy(false);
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
      <div className="expenses__toolbar">
        <div>
          <h2>Membership refunds</h2>
          <p className="expenses__intro">
            Cash returned to members. Distinct from payment reversals. Does not reopen dues.
          </p>
        </div>
        {canRecord && (
          <button type="button" className="button" onClick={() => setShowRecord(true)}>
            Record refund
          </button>
        )}
      </div>
      {error && (
        <p className="expenses__error" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <p className="expenses__muted">Loading…</p>
      ) : items.length === 0 ? (
        <p className="expenses__empty">No refunds yet.</p>
      ) : (
        <>
        {isPhone && (
        <ul className="jazba-cards expenses__cards">
          {items.map((item) => (
            <li key={item.id} className="jazba-card">
              <div className="jazba-card__title">
                <strong>₹{item.amount}</strong>
                <span
                  className={`expenses__status${item.status !== "active" ? " is-voided" : ""}`}
                >
                  {item.status}
                </span>
              </div>
              <div className="jazba-card__meta">
                {item.refunded_at ? formatDateInZone(item.refunded_at, gymTimezone) : "—"}
              </div>
              <dl>
                <div className="jazba-card__row">
                  <dt>Reason</dt>
                  <dd>{item.reason}</dd>
                </div>
              </dl>
              {item.status === "active" && canVoid && (
                <div className="jazba-card__actions">
                  <button
                    type="button"
                    className="expenses__void-link"
                    onClick={() => {
                      setError(null);
                      setVoidReason("");
                      setVoiding(item);
                    }}
                  >
                    Void
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
        )}
        {!isPhone && (
        <div className="expenses__table-wrap jazba-desktop-table">
          <table className="expenses__table">
            <thead>
              <tr>
                <th>When</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Reason</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>
                    {item.refunded_at ? formatDateInZone(item.refunded_at, gymTimezone) : "—"}
                  </td>
                  <td className="expenses__amount">₹{item.amount}</td>
                  <td>
                    <span
                      className={`expenses__status${item.status !== "active" ? " is-voided" : ""}`}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td>{item.reason}</td>
                  <td>
                    {item.status === "active" && canVoid && (
                      <button
                        type="button"
                        className="expenses__void-link"
                        onClick={() => {
                          setError(null);
                          setVoidReason("");
                          setVoiding(item);
                        }}
                      >
                        Void
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        )}
        </>
      )}

      {showRecord && canRecord && (
        <Modal title="Record refund" size="md" onClose={() => setShowRecord(false)}>
          <form className="expenses__form expenses__form--modal" onSubmit={onSubmit}>
            <label className="expenses__field">
              <span>Membership id</span>
              <input
                required
                value={membershipId}
                onChange={(e) => setMembershipId(e.target.value)}
              />
            </label>
            <div className="expenses__form-row">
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
            </div>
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
            <div className="expenses__actions expenses__actions--end">
              <button
                type="button"
                className="button button--secondary"
                onClick={() => setShowRecord(false)}
              >
                Cancel
              </button>
              <button className="button" type="submit" disabled={busy}>
                {busy ? "Saving…" : "Record refund"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {voiding && canVoid && (
        <Modal
          title="Void refund"
          size="sm"
          onClose={() => {
            setVoiding(null);
            setVoidReason("");
          }}
        >
          <form className="expenses__form expenses__form--modal" onSubmit={onVoid}>
            <p className="expenses__hint">
              ₹{voiding.amount} · {voiding.reason}
            </p>
            <label className="expenses__field">
              <span>Reason</span>
              <input
                required
                value={voidReason}
                onChange={(e) => setVoidReason(e.target.value)}
              />
            </label>
            <div className="expenses__actions expenses__actions--end">
              <button
                type="button"
                className="button button--secondary"
                onClick={() => {
                  setVoiding(null);
                  setVoidReason("");
                }}
              >
                Cancel
              </button>
              <button className="button button--danger" type="submit" disabled={busy}>
                {busy ? "Voiding…" : "Confirm void"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </section>
  );
}
