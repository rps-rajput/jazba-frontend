import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { Toast, type ToastTone } from "../../components/Toast";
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
  invoicePaymentStatusClass,
  titleBillingInterval,
  titleInvoicePaymentStatus,
} from "./platformBillingDisplay";
import { PlatformSubscriptionPaymentForm } from "./PlatformSubscriptionPaymentForm";

type ToastState = {
  message: string;
  tone: ToastTone;
};

export function PlatformInvoiceDetail() {
  const { gymId = "", invoiceId = "" } = useParams();
  const [invoice, setInvoice] = useState<PlatformSubscriptionInvoice | null>(null);
  const [payments, setPayments] = useState<PlatformSubscriptionPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const dismissToast = useCallback(() => setToast(null), []);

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
      {toast && (
        <Toast message={toast.message} tone={toast.tone} onDismiss={dismissToast} />
      )}
      <Link
        className="platform__back"
        to={gymId ? `/platform/billing/${gymId}` : "/platform/billing"}
      >
        <span className="platform__back-arrow" aria-hidden="true">
          ←
        </span>
        Back to gym billing
      </Link>
      <h2 className="platform__page-title">
        {invoice?.invoice_number ?? "Invoice detail"}
      </h2>
      {loading && <p className="platform__muted">Loading invoice…</p>}
      {error && (
        <>
          <p className="platform__error">{error}</p>
          <button
            className="button button--ghost"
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
          <dl className="platform__detail-grid">
            <div>
              <dt>Payment status</dt>
              <dd>
                <span className={invoicePaymentStatusClass(invoice.status, invoice.overdue)}>
                  {titleInvoicePaymentStatus(invoice.status)}
                  {invoice.overdue ? " · Overdue" : ""}
                </span>
                {invoice.overdue ? (
                  <div className="platform__muted">Informational; no auto-suspend</div>
                ) : null}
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

          <section className="platform__form-section">
            <h3 className="platform__form-section-title">Payments</h3>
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
          </section>

          <PlatformSubscriptionPaymentForm
            invoice={invoice}
            onToast={(message, tone = "success") => setToast({ message, tone })}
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
