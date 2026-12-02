import { useState, type FormEvent } from "react";

import { Modal } from "../../components/Modal";
import { ApiClientError } from "../../services/apiClient";
import { reversePayment } from "../../services/paymentService";
import type { Payment } from "../../types/payments";

import "./PaymentsPage.scss";

type Props = {
  gymId: string;
  payment: Payment;
  onClose: () => void;
  onReversed: () => void;
};

export function ReversePaymentDialog({ gymId, payment, onClose, onReversed }: Props) {
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!reason.trim()) {
      setError("A non-empty reason is required to reverse a payment.");
      return;
    }
    setSubmitting(true);
    try {
      await reversePayment(gymId, payment.id, reason.trim());
      onReversed();
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to reverse payment.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal title="Reverse payment" size="sm" onClose={onClose}>
      <form className="payments__form" onSubmit={onSubmit}>
        <p className="payments__form-hint">
          {payment.receipt_number} · {payment.amount} · {payment.method}
        </p>
        {error && <p className="payments__error">{error}</p>}
        <div className="payments__field">
          <label htmlFor="reverse-reason">Reason</label>
          <input
            id="reverse-reason"
            required
            maxLength={500}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
        </div>
        <div className="payments__actions">
          <button type="button" className="button button--secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="button button--danger" disabled={submitting}>
            {submitting ? "Reversing…" : "Reverse payment"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
