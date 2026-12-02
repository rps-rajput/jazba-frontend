import { Link } from "react-router-dom";

import type { PlatformSubscriptionInvoice } from "../../services/platformService";
import {
  formatMoney,
  invoicePaymentStatusClass,
  titleInvoicePaymentStatus,
} from "./platformBillingDisplay";

type Props = {
  gymId: string;
  invoices: PlatformSubscriptionInvoice[];
};

export function PlatformInvoiceHistory({ gymId, invoices }: Props) {
  if (invoices.length === 0) {
    return <p className="platform__empty">No subscription invoices for this gym yet.</p>;
  }

  return (
    <div className="platform__table-wrap">
      <table className="platform__table">
        <thead>
          <tr>
            <th scope="col">Invoice</th>
            <th scope="col">Period</th>
            <th scope="col">Members</th>
            <th scope="col">Total</th>
            <th scope="col">Payment</th>
            <th scope="col">Due</th>
          </tr>
        </thead>
        <tbody>
          {invoices.map((invoice) => (
            <tr key={invoice.id}>
              <td>
                <Link
                  className="platform__link"
                  to={`/platform/billing/${gymId}/invoices/${invoice.id}`}
                >
                  {invoice.invoice_number}
                </Link>
              </td>
              <td>
                {invoice.period_start_date} → {invoice.period_end_date}
              </td>
              <td>
                {invoice.member_count_value}
                <div className="platform__muted">{invoice.member_count_basis}</div>
              </td>
              <td>{formatMoney(invoice.currency_code, invoice.total_amount)}</td>
              <td>
                <span className={invoicePaymentStatusClass(invoice.status, invoice.overdue)}>
                  {titleInvoicePaymentStatus(invoice.status)}
                  {invoice.overdue ? " · Overdue" : ""}
                </span>
              </td>
              <td>{invoice.due_date}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="platform__note">
        Overdue is informational only — no grace period and no automatic suspension.
      </p>
    </div>
  );
}
