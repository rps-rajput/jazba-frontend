import { useState, type FormEvent } from "react";

import type { ToastTone } from "../../components/Toast";
import { ApiClientError } from "../../services/apiClient";
import {
  recordPlatformInvoicePayment,
  type PlatformSubscriptionInvoice,
} from "../../services/platformService";
import { newIdempotencyKey } from "./platformBillingDisplay";

type Props = {
  invoice: PlatformSubscriptionInvoice;
  onRecorded: () => void;
  onToast?: (message: string, tone?: ToastTone) => void;
};

export function PlatformSubscriptionPaymentForm({
  invoice,
  onRecorded,
  onToast,
}: Props) {
  const [amount, setAmount] = useState(invoice.outstanding_amount);
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [reasonBusy, setReasonBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fullyPaid = invoice.status === "paid";

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (fullyPaid) return;
    const trimmed = amount.trim();
    if (!trimmed || Number(trimmed) <= 0) {
      setError("Enter a positive payment amount.");
      return;
    }
    setReasonBusy(true);
    setError(null);
    try {
      const result = await recordPlatformInvoicePayment(invoice.id, {
        amount: trimmed,
        idempotency_key: newIdempotencyKey("pay"),
        reference: reference.trim() || null,
        note: note.trim() || null,
      });
      onToast?.(
        result.data.created
          ? `Payment recorded. Invoice is now ${result.data.invoice.status.replaceAll("_", " ")}.`
          : "Idempotent replay — existing payment returned.",
      );
      setReference("");
      setNote("");
      onRecorded();
    } catch (err: unknown) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to record payment.",
      );
    } finally {
      setReasonBusy(false);
    }
  }

  if (fullyPaid) {
    return <p className="platform__muted">This invoice is fully paid.</p>;
  }

  return (
    <form className="platform__dialog" onSubmit={(event) => void onSubmit(event)}>
      <h4 className="platform__form-section-title">Record manual payment</h4>
      <p className="platform__muted">
        Outstanding {invoice.currency_code} {invoice.outstanding_amount}. Overpayment is rejected.
      </p>
      {error && <p className="platform__error">{error}</p>}
      <div className="platform__form-grid">
        <div className="platform__field">
          <label htmlFor="pay-amount">
            Amount <span className="platform__required" aria-hidden="true">*</span>
          </label>
          <input
            id="pay-amount"
            type="text"
            inputMode="decimal"
            required
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
          />
        </div>
        <div className="platform__field">
          <label htmlFor="pay-reference">Reference (optional)</label>
          <input
            id="pay-reference"
            value={reference}
            onChange={(event) => setReference(event.target.value)}
          />
        </div>
        <div className="platform__field platform__field--full">
          <label htmlFor="pay-note">Note (optional)</label>
          <textarea
            id="pay-note"
            rows={2}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </div>
      </div>
      <div className="platform__actions platform__actions--end">
        <button className="button" type="submit" disabled={reasonBusy}>
          {reasonBusy ? "Recording…" : "Record payment"}
        </button>
      </div>
    </form>
  );
}
