import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";

import { useAuth } from "../auth/useAuth";
import { ApiClientError } from "../../services/apiClient";
import {
  activateMember,
  deactivateMember,
  fetchMember,
} from "../../services/memberService";
import { listMemberPayments } from "../../services/paymentService";
import type { DuplicatePhoneWarning, Member } from "../../types/members";
import type { Payment } from "../../types/payments";

import "./MembersPage.scss";

export function MemberDetailPage() {
  const { memberId } = useParams<{ memberId: string }>();
  const { profile } = useAuth();
  const gymId = profile?.current_gym?.id;
  const location = useLocation();
  const initialWarning =
    (location.state as { duplicatePhoneWarning?: DuplicatePhoneWarning | null } | null)
      ?.duplicatePhoneWarning ?? null;

  const [member, setMember] = useState<Member | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warning] = useState<DuplicatePhoneWarning | null>(initialWarning);

  useEffect(() => {
    if (!gymId || !memberId) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    Promise.all([
      fetchMember(gymId, memberId, controller.signal),
      listMemberPayments(gymId, memberId, { pageSize: 50 }, controller.signal),
    ])
      .then(([memberResponse, paymentsResponse]) => {
        setMember(memberResponse.data);
        setPayments(paymentsResponse.data.items);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(
          err instanceof ApiClientError
            ? err.message
            : err instanceof Error
              ? err.message
              : "Unable to load member.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [gymId, memberId]);

  async function toggleActive() {
    if (!gymId || !member) return;
    setBusy(true);
    setError(null);
    try {
      const response = member.is_active
        ? await deactivateMember(gymId, member.id)
        : await activateMember(gymId, member.id);
      setMember(response.data);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to update member.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (!gymId || !memberId) {
    return (
      <section className="members">
        <h2>Member</h2>
        <p className="members__empty">Member not found.</p>
      </section>
    );
  }

  return (
    <section className="members">
      <h2>Member detail</h2>
      <p className="members__intro">
        Profile and membership history. Enrollment actions arrive in the next milestone.
      </p>
      {error && <p className="members__error">{error}</p>}
      {warning && (
        <p className="members__warn">
          {warning.message}{" "}
          {warning.members.map((item) => (
            <Link key={item.id} className="members__link" to={`/members/${item.id}`}>
              {item.member_code}
            </Link>
          ))}
        </p>
      )}
      {loading && <p className="members__muted">Loading…</p>}
      {!loading && member && (
        <>
          <dl className="members__grid">
            <div>
              <dt>Code</dt>
              <dd>{member.member_code}</dd>
            </div>
            <div>
              <dt>Name</dt>
              <dd>{member.full_name}</dd>
            </div>
            <div>
              <dt>Phone</dt>
              <dd>{member.phone}</dd>
            </div>
            <div>
              <dt>Joined</dt>
              <dd>{member.joining_date}</dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>{member.is_active ? "Active" : "Inactive"}</dd>
            </div>
          </dl>

          <div className="members__actions">
            {member.is_active && (
              <Link className="members__create" to={`/members/${member.id}/enroll`}>
                Enroll / renew
              </Link>
            )}
            <button
              type="button"
              className="members__button"
              disabled={busy}
              onClick={toggleActive}
            >
              {member.is_active ? "Deactivate member" : "Activate member"}
            </button>
            <Link className="members__link" to="/members">
              Back to list
            </Link>
          </div>

          <div className="members__panel">
            <h3>Current membership</h3>
            {member.current_membership ? (
              <dl className="members__grid">
                <div>
                  <dt>Plan</dt>
                  <dd>{member.current_membership.plan_name}</dd>
                </div>
                <div>
                  <dt>Status</dt>
                  <dd>{member.current_membership.status}</dd>
                </div>
                <div>
                  <dt>Start</dt>
                  <dd>{member.current_membership.start_date}</dd>
                </div>
                <div>
                  <dt>End</dt>
                  <dd>{member.current_membership.end_date}</dd>
                </div>
                <div>
                  <dt>Agreed price</dt>
                  <dd>{member.current_membership.agreed_price}</dd>
                </div>
                <div>
                  <dt>Discount</dt>
                  <dd>{member.current_membership.discount_amount}</dd>
                </div>
                <div>
                  <dt>Payment status</dt>
                  <dd>{member.current_membership.payment_status ?? "—"}</dd>
                </div>
                <div>
                  <dt>Outstanding</dt>
                  <dd>{member.current_membership.amount_outstanding ?? "—"}</dd>
                </div>
              </dl>
            ) : (
              <p className="members__empty">No current membership.</p>
            )}
          </div>

          <div className="members__panel">
            <h3>Payment history</h3>
            {payments.length === 0 ? (
              <p className="members__empty">No payments recorded yet.</p>
            ) : (
              <table className="members__table">
                <thead>
                  <tr>
                    <th>Receipt</th>
                    <th>Paid at</th>
                    <th>Amount</th>
                    <th>Method</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {payments.map((payment) => (
                    <tr key={payment.id}>
                      <td>{payment.receipt_number}</td>
                      <td>
                        {payment.paid_at
                          ? new Date(payment.paid_at).toLocaleString()
                          : "—"}
                      </td>
                      <td>{payment.amount}</td>
                      <td>{payment.method}</td>
                      <td>{payment.status}</td>
                      <td>
                        <Link
                          className="members__link"
                          to={`/payments/${payment.id}/receipt`}
                        >
                          Receipt
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="members__panel">
            <h3>Membership history</h3>
            {(member.membership_history ?? []).length === 0 ? (
              <p className="members__empty">No membership records yet.</p>
            ) : (
              <table className="members__table">
                <thead>
                  <tr>
                    <th>Plan</th>
                    <th>Start</th>
                    <th>End</th>
                    <th>Agreed</th>
                    <th>Discount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(member.membership_history ?? []).map((row) => (
                    <tr key={row.id}>
                      <td>{row.plan_name}</td>
                      <td>{row.start_date}</td>
                      <td>{row.end_date}</td>
                      <td>{row.agreed_price}</td>
                      <td>{row.discount_amount}</td>
                      <td>{row.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </section>
  );
}
