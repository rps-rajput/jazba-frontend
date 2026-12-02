import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { WhatsAppNotifyButton } from "../../components/WhatsAppNotifyButton";
import { authorizationErrorMessage } from "../auth/authorizationMessage";
import { useAuth } from "../auth/useAuth";
import { usePermission } from "../auth/usePermission";
import { useIsPhone } from "../../lib/useIsPhone";
import { dueWhatsappVars } from "../../lib/whatsapp";
import { listPaymentDues } from "../../services/paymentService";
import type { PaymentDueItem } from "../../types/payments";
import { PaymentsTabs } from "./PaymentsTabs";

import "./PaymentsPage.scss";

export function DuesPage() {
  const { profile } = useAuth();
  const gymId = profile?.current_gym?.id;
  const gymName = profile?.current_gym?.name ?? "your gym";
  const currency = profile?.current_gym?.currency_code ?? "INR";
  const canRecordPayment = usePermission("payments.record");
  const isPhone = useIsPhone();
  const [items, setItems] = useState<PaymentDueItem[]>([]);
  const [loading, setLoading] = useState(Boolean(gymId));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!gymId) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    listPaymentDues(gymId, { pageSize: 100 }, controller.signal)
      .then((response) => setItems(response.data.items))
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(authorizationErrorMessage(err, "Unable to load dues."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [gymId]);

  if (!gymId) {
    return (
      <section className="payments">
        <h2>Pending dues</h2>
        <p className="payments__empty">No gym is selected.</p>
      </section>
    );
  }

  return (
    <section className="payments">
      <PaymentsTabs />
      <header className="payments__hero">
        <div>
          <h2>Pending dues</h2>
          <p className="payments__intro">
            Memberships with outstanding balances, including expired coverage and inactive members.
          </p>
        </div>
      </header>

      {error && <p className="payments__error">{error}</p>}
      {loading && <p className="payments__muted">Loading…</p>}
      {!loading && items.length === 0 && (
        <p className="payments__empty">No outstanding dues.</p>
      )}
      {!loading && items.length > 0 && (
        <>
        {isPhone && (
        <ul className="jazba-cards payments__cards">
          {items.map((row) => (
            <li key={row.membership_id} className="jazba-card">
              <div className="jazba-card__title">
                <Link className="payments__link" to={`/members/${row.member_id}`}>
                  {row.full_name ?? "—"}
                </Link>
              </div>
              <div className="jazba-card__meta">
                {row.member_code ?? "—"} · {row.phone ?? "—"}
                {row.is_active === false ? " · Inactive member" : ""}
              </div>
              <dl>
                <div className="jazba-card__row">
                  <dt>Plan</dt>
                  <dd>
                    {row.plan_name}
                    <div className="payments__plan-status">{row.membership_status}</div>
                  </dd>
                </div>
                <div className="jazba-card__row">
                  <dt>End</dt>
                  <dd>{row.end_date}</dd>
                </div>
                <div className="jazba-card__row">
                  <dt>Outstanding</dt>
                  <dd className="payments__amount payments__amount--due">{row.amount_outstanding}</dd>
                </div>
              </dl>
              <div className="jazba-card__actions">
                <WhatsAppNotifyButton
                  phone={row.phone}
                  reminderId={row.membership_id}
                  vars={dueWhatsappVars({
                    fullName: row.full_name,
                    gymName,
                    currency,
                    amount: row.amount_outstanding,
                    planName: row.plan_name,
                    endDate: row.end_date,
                  })}
                />
                {canRecordPayment && (
                  <Link
                    className="button button--sm"
                    to={`/members/${row.member_id}?pay=${row.membership_id}`}
                  >
                    Record payment
                  </Link>
                )}
              </div>
            </li>
          ))}
        </ul>
        )}
        {!isPhone && (
        <div className="payments__table-wrap jazba-desktop-table">
          <table className="payments__table">
            <thead>
              <tr>
                <th>Member</th>
                <th>Phone</th>
                <th>Plan</th>
                <th>End</th>
                <th>Due</th>
                <th>Paid</th>
                <th>Outstanding</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((row) => (
                <tr key={row.membership_id}>
                  <td>
                    <Link className="payments__link" to={`/members/${row.member_id}`}>
                      {row.full_name ?? "—"} ({row.member_code ?? "—"})
                    </Link>
                    {row.is_active === false && (
                      <div className="payments__member-meta">Inactive member</div>
                    )}
                  </td>
                  <td>{row.phone ?? "—"}</td>
                  <td>
                    {row.plan_name}
                    <div className="payments__plan-status">{row.membership_status}</div>
                  </td>
                  <td>{row.end_date}</td>
                  <td className="payments__amount">{row.amount_due}</td>
                  <td className="payments__amount">{row.amount_paid}</td>
                  <td className="payments__amount payments__amount--due">
                    {row.amount_outstanding}
                  </td>
                  <td>
                    <div className="payments__row-actions">
                      <WhatsAppNotifyButton
                        phone={row.phone}
                        reminderId={row.membership_id}
                        vars={dueWhatsappVars({
                          fullName: row.full_name,
                          gymName,
                          currency,
                          amount: row.amount_outstanding,
                          planName: row.plan_name,
                          endDate: row.end_date,
                        })}
                      />
                      {canRecordPayment ? (
                        <Link
                          className="button button--sm"
                          to={`/members/${row.member_id}?pay=${row.membership_id}`}
                        >
                          Record payment
                        </Link>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        )}
        </>
      )}
    </section>
  );
}
