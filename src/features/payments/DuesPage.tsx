import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";

import { authorizationErrorMessage } from "../auth/authorizationMessage";
import { useAuth } from "../auth/useAuth";
import { usePermission } from "../auth/usePermission";
import { listPaymentDues } from "../../services/paymentService";
import type { PaymentDueItem } from "../../types/payments";

import "./PaymentsPage.scss";

export function DuesPage() {
  const { profile } = useAuth();
  const gymId = profile?.current_gym?.id;
  const canRecordPayment = usePermission("payments.record");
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
      <h2>Pending dues</h2>
      <p className="payments__intro">
        Memberships with outstanding balances, including expired coverage and inactive members.
      </p>
      {error && <p className="payments__error">{error}</p>}
      {loading && <p className="payments__muted">Loading…</p>}
      {!loading && items.length === 0 && (
        <p className="payments__empty">No outstanding dues.</p>
      )}
      {!loading && items.length > 0 && (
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
              <th />
            </tr>
          </thead>
          <tbody>
            {items.map((row) => (
              <tr key={row.membership_id}>
                <td>
                  <Link className="payments__link" to={`/members/${row.member_id}`}>
                    {row.full_name ?? "—"} ({row.member_code ?? "—"})
                  </Link>
                  {row.is_active === false ? " · inactive" : ""}
                </td>
                <td>{row.phone ?? "—"}</td>
                <td>
                  {row.plan_name}
                  <div className="payments__muted">{row.membership_status}</div>
                </td>
                <td>{row.end_date}</td>
                <td>{row.amount_due}</td>
                <td>{row.amount_paid}</td>
                <td>{row.amount_outstanding}</td>
                <td>
                  {canRecordPayment ? (
                    <Link
                      className="payments__link"
                      to={`/members/${row.member_id}?pay=${row.membership_id}`}
                    >
                      Record payment
                    </Link>
                  ) : (
                    "—"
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
