import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { useAuth } from "../auth/useAuth";
import { formatDateInZone } from "../../lib/gymTime";
import { ApiClientError } from "../../services/apiClient";
import {
  getBillingInvoice,
  listBillingPayments,
} from "../../services/billingService";
import type { OwnerInvoice, OwnerPayment } from "../../types/billing";

import {
  formatMoney,
  titleBillingInterval,
  titleInvoicePaymentStatus,
  titleMemberCountBasis,
} from "./billingDisplay";

import "./BillingPage.scss";

export function BillingInvoiceDetailPage() {
  const { invoiceId = "" } = useParams();
  const { profile } = useAuth();
  const gym = profile?.current_gym;
  const gymId = gym?.id;
  const timezone = gym?.timezone ?? "Asia/Kolkata";
  const isOwner = gym?.role === "GYM_OWNER";

  const [invoice, setInvoice] = useState<OwnerInvoice | null>(null);
  const [payments, setPayments] = useState<OwnerPayment[]>([]);
  const [loading, setLoading] = useState(Boolean(gymId && invoiceId));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!gymId || !invoiceId || !isOwner) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    Promise.all([
      getBillingInvoice(gymId, invoiceId, controller.signal),
      listBillingPayments(gymId, controller.signal),
    ])
      .then(([invoiceRes, paymentsRes]) => {
        setInvoice(invoiceRes.data.invoice);
        setPayments(
          paymentsRes.data.items.filter((row) => row.invoice_id === invoiceId),
        );
      })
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
  }, [gymId, invoiceId, isOwner]);

  if (!gymId) {
    return (
      <section className="billing">
        <h2>Invoice</h2>
        <p className="billing__empty">No gym is selected.</p>
      </section>
    );
  }

  if (!isOwner) {
    return (
      <section className="billing">
        <h2>Invoice</h2>
        <p className="billing__empty">Gym owner access is required.</p>
      </section>
    );
  }

  return (
    <section className="billing">
      <Link className="billing__back" to="/billing">
        <span aria-hidden="true">←</span> Back to billing
      </Link>
      <h2>Invoice detail</h2>
      {loading && <p className="billing__muted">Loading invoice…</p>}
      {error && <p className="billing__error">{error}</p>}

      {!loading && invoice && (
        <>
          <div className="billing__card">
            <h3>{invoice.invoice_number}</h3>
            <dl className="billing__dl">
              <dt>Payment status</dt>
              <dd>
                {titleInvoicePaymentStatus(invoice.status)}
                {invoice.overdue ? " · Overdue (informational; no auto-suspend)" : ""}
              </dd>
              <dt>Billing interval</dt>
              <dd>{titleBillingInterval(invoice.billing_interval)}</dd>
              <dt>Period</dt>
              <dd>
                {invoice.period_start_date} → {invoice.period_end_date}
              </dd>
              <dt>Members on invoice</dt>
              <dd>
                {invoice.member_count_value} (
                {titleMemberCountBasis(invoice.member_count_basis)}; as of{" "}
                {invoice.member_count_as_of_date})
              </dd>
              <dt>Fixed price</dt>
              <dd>{formatMoney(invoice.currency_code, invoice.fixed_price_amount)}</dd>
              <dt>Additional members</dt>
              <dd>
                {invoice.additional_member_count} ×{" "}
                {formatMoney(invoice.currency_code, invoice.additional_member_rate)} ={" "}
                {formatMoney(invoice.currency_code, invoice.additional_member_charge)}
              </dd>
              <dt>Onboarding fee</dt>
              <dd>
                {invoice.onboarding_fee_amount
                  ? formatMoney(invoice.currency_code, invoice.onboarding_fee_amount)
                  : "—"}
              </dd>
              <dt>Subtotal</dt>
              <dd>{formatMoney(invoice.currency_code, invoice.subtotal_amount)}</dd>
              <dt>Total</dt>
              <dd>{formatMoney(invoice.currency_code, invoice.total_amount)}</dd>
              <dt>Amount paid</dt>
              <dd>{formatMoney(invoice.currency_code, invoice.amount_paid_total)}</dd>
              <dt>Outstanding</dt>
              <dd>{formatMoney(invoice.currency_code, invoice.outstanding_amount)}</dd>
              <dt>Due date</dt>
              <dd>
                {invoice.due_date} ({invoice.payment_terms.replaceAll("_", " ")})
              </dd>
              <dt>Issued</dt>
              <dd>{formatDateInZone(invoice.issued_at, timezone)}</dd>
              <dt>Paid at</dt>
              <dd>
                {invoice.paid_at ? formatDateInZone(invoice.paid_at, timezone) : "—"}
              </dd>
              <dt>Pricing source</dt>
              <dd>
                {invoice.pricing_source_name ?? invoice.pricing_source_type}
              </dd>
            </dl>
            <p className="billing__note">
              This invoice snapshot is historical and is not recalculated when pricing
              changes. Live member counts on the billing summary are separate.
            </p>
          </div>

          <div className="billing__card">
            <h3>Payments on this invoice</h3>
            {payments.length === 0 ? (
              <p className="billing__empty">No payments recorded against this invoice.</p>
            ) : (
              <div className="billing__table-wrap">
                <table className="billing__table">
                  <thead>
                    <tr>
                      <th scope="col">Paid at</th>
                      <th scope="col">Amount</th>
                      <th scope="col">Reference</th>
                      <th scope="col">Note</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map((payment) => (
                      <tr key={payment.id}>
                        <td>{formatDateInZone(payment.paid_at, timezone)}</td>
                        <td>
                          {formatMoney(payment.currency_code, payment.amount)}
                        </td>
                        <td>{payment.reference ?? "—"}</td>
                        <td>{payment.note ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
