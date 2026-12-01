import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";

import { authorizationErrorMessage } from "../auth/authorizationMessage";
import { useAuth } from "../auth/useAuth";
import { usePermission } from "../auth/usePermission";
import { formatTimeInZone } from "../../lib/gymTime";
import { listMemberAttendance } from "../../services/attendanceService";
import {
  activateMember,
  deactivateMember,
  fetchMember,
} from "../../services/memberService";
import {
  listMemberPayments,
  recordPayment,
  reversePayment,
} from "../../services/paymentService";
import type { AttendanceRecord, MemberAttendanceSummary } from "../../types/attendance";
import type { DuplicatePhoneWarning, Member, MembershipSummary } from "../../types/members";
import type { Payment, PaymentMethod } from "../../types/payments";
import { PAYMENT_METHODS } from "../../types/payments";

import "./MembersPage.scss";

function payableMemberships(member: Member): MembershipSummary[] {
  const rows = member.membership_history ?? [];
  return rows.filter((row) => {
    const outstanding = Number(row.amount_outstanding ?? "0");
    return Number.isFinite(outstanding) && outstanding > 0;
  });
}

export function MemberDetailPage() {
  const { memberId } = useParams<{ memberId: string }>();
  const { profile } = useAuth();
  const gymId = profile?.current_gym?.id;
  const timeZone = profile?.current_gym?.timezone ?? "Asia/Kolkata";
  const isOwner = profile?.current_gym?.role === "GYM_OWNER";
  const canManageMember = usePermission("members.manage");
  const canEnroll = usePermission("memberships.enroll");
  const canRenew = usePermission("memberships.renew");
  const canViewMemberships = usePermission("memberships.view");
  const canViewPayments = usePermission("payments.view");
  const canRecordPayment = usePermission("payments.record");
  const canViewAttendance = usePermission("attendance.view");
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const payMembershipId = searchParams.get("pay");
  const initialWarning =
    (location.state as { duplicatePhoneWarning?: DuplicatePhoneWarning | null } | null)
      ?.duplicatePhoneWarning ?? null;

  const [member, setMember] = useState<Member | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [attendanceItems, setAttendanceItems] = useState<AttendanceRecord[]>([]);
  const [attendanceSummary, setAttendanceSummary] = useState<MemberAttendanceSummary | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warning] = useState<DuplicatePhoneWarning | null>(initialWarning);
  const [membershipId, setMembershipId] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [note, setNote] = useState("");
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [busyPaymentId, setBusyPaymentId] = useState<string | null>(null);

  const dues = useMemo(
    () =>
      member && canViewPayments && canViewMemberships
        ? payableMemberships(member)
        : [],
    [member, canViewPayments, canViewMemberships],
  );

  async function reload(signal?: AbortSignal) {
    if (!gymId || !memberId) return;
    const memberResponse = await fetchMember(gymId, memberId, signal);
    setMember(memberResponse.data);
    if (canViewPayments) {
      try {
        const paymentsResponse = await listMemberPayments(
          gymId,
          memberId,
          { pageSize: 50 },
          signal,
        );
        if (signal?.aborted) return;
        setPayments(paymentsResponse.data.items);
      } catch (err) {
        if (signal?.aborted) return;
        setPayments([]);
        setError(authorizationErrorMessage(err, "Unable to load payment history."));
      }
    } else {
      setPayments([]);
    }
    if (canViewAttendance) {
      try {
        const attendanceResponse = await listMemberAttendance(
          gymId,
          memberId,
          { pageSize: 10 },
          signal,
        );
        if (signal?.aborted) return;
        setAttendanceItems(attendanceResponse.data.items);
        setAttendanceSummary(attendanceResponse.meta.summary ?? null);
      } catch {
        if (signal?.aborted) return;
        setAttendanceItems([]);
        setAttendanceSummary(null);
      }
    } else {
      setAttendanceItems([]);
      setAttendanceSummary(null);
    }
  }

  useEffect(() => {
    if (!gymId || !memberId) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    reload(controller.signal)
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setMember(null);
        setPayments([]);
        setError(authorizationErrorMessage(err, "Unable to load member."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [gymId, memberId, canViewPayments, canViewAttendance]);

  useEffect(() => {
    if (!dues.length) {
      setMembershipId("");
      setAmount("");
      return;
    }
    const preferred =
      dues.find((row) => row.id === payMembershipId) ?? dues[0];
    setMembershipId(preferred.id);
    setAmount(preferred.amount_outstanding ?? "");
  }, [dues, payMembershipId]);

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
      setError(authorizationErrorMessage(err, "Unable to update member."));
    } finally {
      setBusy(false);
    }
  }

  async function onRecordPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!gymId || !membershipId || !canRecordPayment) return;
    setSubmittingPayment(true);
    setError(null);
    try {
      const response = await recordPayment(gymId, {
        membership_id: membershipId,
        amount: amount.trim(),
        method,
        note: note.trim() || null,
        idempotency_key: crypto.randomUUID(),
      });
      await reload();
      setNote("");
      navigate(`/payments/${response.data.id}/receipt`);
    } catch (err) {
      setError(authorizationErrorMessage(err, "Unable to record payment."));
    } finally {
      setSubmittingPayment(false);
    }
  }

  async function onReverse(payment: Payment) {
    if (!gymId || !isOwner) return;
    const reason = window.prompt("Reason for full reversal?");
    if (reason === null) return;
    if (!reason.trim()) {
      setError("A non-empty reason is required to reverse a payment.");
      return;
    }
    setBusyPaymentId(payment.id);
    setError(null);
    try {
      await reversePayment(gymId, payment.id, reason.trim());
      await reload();
    } catch (err) {
      setError(authorizationErrorMessage(err, "Unable to reverse payment."));
    } finally {
      setBusyPaymentId(null);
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
        Profile, membership history, and payments. Inactive members can still record payments against
        outstanding balances.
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
            {member.is_active && canEnroll && (
              <Link className="members__create" to={`/members/${member.id}/enroll`}>
                Enroll
              </Link>
            )}
            {member.is_active && canRenew && (
              <Link className="members__create" to={`/members/${member.id}/renew`}>
                Renew
              </Link>
            )}
            {canManageMember && (
              <button
                type="button"
                className="members__button"
                disabled={busy}
                onClick={toggleActive}
              >
                {member.is_active ? "Deactivate member" : "Activate member"}
              </button>
            )}
            <Link className="members__link" to="/members">
              Back to list
            </Link>
          </div>

          {canViewMemberships && (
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
                {canViewPayments && (
                  <>
                    <div>
                      <dt>Payment status</dt>
                      <dd>{member.current_membership.payment_status ?? "—"}</dd>
                    </div>
                    <div>
                      <dt>Outstanding</dt>
                      <dd>{member.current_membership.amount_outstanding ?? "—"}</dd>
                    </div>
                  </>
                )}
              </dl>
            ) : (
              <p className="members__empty">No current membership.</p>
            )}
          </div>
          )}

          {canViewMemberships && canRecordPayment && dues.length > 0 && (
            <div className="members__panel">
              <h3>Record payment</h3>
              <form className="members__form" onSubmit={onRecordPayment}>
                <div className="members__field">
                  <label htmlFor="pay-membership">Membership</label>
                  <select
                    id="pay-membership"
                    required
                    value={membershipId}
                    onChange={(event) => {
                      const nextId = event.target.value;
                      setMembershipId(nextId);
                      const selected = dues.find((row) => row.id === nextId);
                      setAmount(selected?.amount_outstanding ?? "");
                    }}
                  >
                    {dues.map((row) => (
                      <option key={row.id} value={row.id}>
                        {row.plan_name} · outstanding {row.amount_outstanding} · {row.status}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="members__field">
                  <label htmlFor="pay-amount">Amount</label>
                  <input
                    id="pay-amount"
                    required
                    inputMode="decimal"
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                  />
                </div>
                <div className="members__field">
                  <label htmlFor="pay-method">Method</label>
                  <select
                    id="pay-method"
                    value={method}
                    onChange={(event) => setMethod(event.target.value as PaymentMethod)}
                  >
                    {PAYMENT_METHODS.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="members__field">
                  <label htmlFor="pay-note">Note</label>
                  <textarea
                    id="pay-note"
                    rows={2}
                    maxLength={500}
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                  />
                </div>
                <button className="members__submit" type="submit" disabled={submittingPayment}>
                  {submittingPayment ? "Recording…" : "Record payment"}
                </button>
              </form>
            </div>
          )}

          {canViewAttendance && (
          <div className="members__panel">
            <h3>Attendance</h3>
            {attendanceSummary ? (
              <dl className="members__grid">
                <div>
                  <dt>Last visit</dt>
                  <dd>{attendanceSummary.last_visit_date ?? "—"}</dd>
                </div>
                <div>
                  <dt>Visits last 30 days</dt>
                  <dd>{attendanceSummary.visits_last_30}</dd>
                </div>
                <div>
                  <dt>Visit days last 30</dt>
                  <dd>{attendanceSummary.visit_days_last_30}</dd>
                </div>
                <div>
                  <dt>Total visit days</dt>
                  <dd>{attendanceSummary.total_visit_days}</dd>
                </div>
              </dl>
            ) : (
              <p className="members__empty">No attendance summary yet.</p>
            )}
            {attendanceItems.length === 0 ? (
              <p className="members__empty">No recent punches.</p>
            ) : (
              <table className="members__table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Shift</th>
                    <th>Type</th>
                    <th>Time</th>
                    <th>Source</th>
                  </tr>
                </thead>
                <tbody>
                  {attendanceItems.map((row) => (
                    <tr key={row.id}>
                      <td>{row.attendance_date}</td>
                      <td>{row.shift}</td>
                      <td>{String(row.attendance_type).toUpperCase()}</td>
                      <td>{formatTimeInZone(row.punched_at, timeZone)}</td>
                      <td>{row.source}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <p>
              <Link className="members__link" to="/attendance">
                Open attendance
              </Link>
            </p>
          </div>
          )}

          {canViewPayments && (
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
                        {isOwner && payment.status === "recorded" && (
                          <>
                            {" · "}
                            <button
                              type="button"
                              className="members__button"
                              disabled={busyPaymentId === payment.id}
                              onClick={() => onReverse(payment)}
                            >
                              Reverse
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          )}

          {canViewMemberships && (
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
                    {canViewPayments && <th>Outstanding</th>}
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
                      {canViewPayments && <td>{row.amount_outstanding ?? "—"}</td>}
                      <td>{row.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          )}
        </>
      )}
    </section>
  );
}
