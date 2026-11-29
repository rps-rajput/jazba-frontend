import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { formatDateInZone } from "../../lib/gymTime";
import { ApiClientError } from "../../services/apiClient";
import {
  fetchPlatformSubscriptionInvoice,
  listPlatformInvoicePayments,
  type PlatformSubscriptionInvoice,
  type PlatformSubscriptionPayment,
} from "../../services/platformService";
import {
  formatMoney,
  titleBillingInterval,
  titleInvoicePaymentStatus,
} from "./platformBillingDisplay";
import { PlatformSubscriptionPaymentForm } from "./PlatformSubscriptionPaymentForm";

export function PlatformInvoiceDetail() {
  const { gymId = "", invoiceId = "" } = useParams();
  const [invoice, setInvoice] = useState<PlatformSubscriptionInvoice | null>(null);
  const [payments, setPayments] = useState<PlatformSubscriptionPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (signal?: AbortSignal) => {
      if (!invoiceId) return;
      const [invoiceRes, paymentsRes] = await Promise.all([
        fetchPlatformSubscriptionInvoice(invoiceId, signal),
        listPlatformInvoicePayments(invoiceId, signal),
      ]);
      setInvoice(invoiceRes.data.invoice);
      setPayments(paymentsRes.data.items);
    },
    [invoiceId],
  );

  useEffect(() => {
    if (!invoiceId) return;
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
              : "Unable to load invoice.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [invoiceId, load]);

  return (
    <div>
      <p className="platform__note">
        <Link className="platform__link" to={gymId ? `/platform/billing/${gymId}` : "/platform/billing"}>
          ← Back to gym billing
        </Link>
      </p>
      <h3>Invoice detail</h3>
      {loading && <p className="platform__muted">Loading invoice…</p>}
      {error && (
        <>
          <p className="platform__error">{error}</p>
          <button
            className="platform__button platform__button--ghost"
            type="button"
            onClick={() => {
              setLoading(true);
              setError(null);
              void load()
                .catch((err: unknown) => {
                  setError(
                    err instanceof ApiClientError
                      ? err.message
                      : err instanceof Error
                        ? err.message
                        : "Unable to load invoice.",
                  );
                })
                .finally(() => setLoading(false));
            }}
          >
            Retry
          </button>
        </>
      )}

      {!loading && invoice && (
        <>
          <h4>{invoice.invoice_number}</h4>
          <dl className="members__grid">
            <div>
              <dt>Payment status</dt>
              <dd>
                {titleInvoicePaymentStatus(invoice.status)}
                {invoice.overdue
                  ? " · Overdue (informational; no auto-suspend)"
                  : ""}
              </dd>
            </div>
            <div>
              <dt>Interval</dt>
              <dd>{titleBillingInterval(invoice.billing_interval)}</dd>
            </div>
            <div>
              <dt>Period</dt>
              <dd>
                {invoice.period_start_date} → {invoice.period_end_date}
              </dd>
            </div>
            <div>
              <dt>Members (historical)</dt>
              <dd>
                {invoice.member_count_value} · {invoice.member_count_basis}
              </dd>
            </div>
            <div>
              <dt>Total</dt>
              <dd>{formatMoney(invoice.currency_code, invoice.total_amount)}</dd>
            </div>
            <div>
              <dt>Outstanding</dt>
              <dd>{formatMoney(invoice.currency_code, invoice.outstanding_amount)}</dd>
            </div>
            <div>
              <dt>Due</dt>
              <dd>
                {invoice.due_date} ({invoice.payment_terms.replaceAll("_", " ")})
              </dd>
            </div>
            <div>
              <dt>Issued</dt>
              <dd>{formatDateInZone(invoice.issued_at, "Asia/Kolkata")}</dd>
            </div>
            <div>
              <dt>Pricing source</dt>
              <dd>
                {invoice.pricing_source_name ?? invoice.pricing_source_type}
                {invoice.pricing_source_id
                  ? ` (${invoice.pricing_source_id.slice(0, 8)}…)`
                  : ""}
              </dd>
            </div>
            <div>
              <dt>Issued by</dt>
              <dd>{invoice.issued_by_user_id.slice(0, 8)}…</dd>
            </div>
          </dl>

          <h4>Payments</h4>
          {payments.length === 0 ? (
            <p className="platform__empty">No payments recorded yet.</p>
          ) : (
            <div className="platform__table-wrap">
              <table className="platform__table">
                <thead>
                  <tr>
                    <th scope="col">Paid at</th>
                    <th scope="col">Amount</th>
                    <th scope="col">Reference</th>
                    <th scope="col">Note</th>
                    <th scope="col">Recorder</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((payment) => (
                    <tr key={payment.id}>
                      <td>{formatDateInZone(payment.paid_at, "Asia/Kolkata")}</td>
                      <td>{formatMoney(payment.currency_code, payment.amount)}</td>
                      <td>{payment.reference ?? "—"}</td>
                      <td>{payment.note ?? "—"}</td>
                      <td>{payment.recorded_by_user_id.slice(0, 8)}…</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <PlatformSubscriptionPaymentForm
            invoice={invoice}
            onRecorded={() => {
              setLoading(true);
              void load()
                .catch((err: unknown) => {
                  setError(
                    err instanceof ApiClientError
                      ? err.message
                      : err instanceof Error
                        ? err.message
                        : "Unable to refresh invoice.",
                  );
                })
                .finally(() => setLoading(false));
            }}
          />
        </>
      )}
    </div>
  );
}
