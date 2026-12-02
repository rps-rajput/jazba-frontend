import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";

import { Modal } from "../../components/Modal";
import { WhatsAppNotifyButton } from "../../components/WhatsAppNotifyButton";
import { authorizationErrorMessage } from "../auth/authorizationMessage";
import { useAuth } from "../auth/useAuth";
import { usePermission } from "../auth/usePermission";
import { ReversePaymentDialog } from "../payments/ReversePaymentDialog";
import { formatTimeInZone, localDateInZone } from "../../lib/gymTime";
import { dueWhatsappVars } from "../../lib/whatsapp";
import { listMemberAttendance } from "../../services/attendanceService";
import {
  activateMember,
  deactivateMember,
  fetchMember,
} from "../../services/memberService";
import { listMemberPayments, recordPayment } from "../../services/paymentService";
import type { AttendanceRecord, MemberAttendanceSummary } from "../../types/attendance";
import type { DuplicatePhoneWarning, Member, MembershipSummary } from "../../types/members";
import type { Payment, PaymentMethod } from "../../types/payments";
import { PAYMENT_METHODS } from "../../types/payments";

import { membershipActions } from "./membershipFlow";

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
  const locationState =
    (location.state as {
      duplicatePhoneWarning?: DuplicatePhoneWarning | null;
      from?: "history" | "members";
    } | null) ?? null;
  const cameFromHistory = locationState?.from === "history";
  const initialWarning = locationState?.duplicatePhoneWarning ?? null;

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
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [reversing, setReversing] = useState<Payment | null>(null);

  const dues = useMemo(
    () =>
      member && canViewPayments && canViewMemberships
        ? payableMemberships(member)
        : [],
    [member, canViewPayments, canViewMemberships],
  );

  const membershipAction = useMemo(
    () =>
      member
        ? membershipActions(member, localDateInZone(timeZone), { canEnroll, canRenew })
        : { enroll: false, upgrade: false, renew: false },
    [member, timeZone, canEnroll, canRenew],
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

  useEffect(() => {
    if (payMembershipId && canRecordPayment && dues.some((row) => row.id === payMembershipId)) {
      setShowPaymentModal(true);
    }
  }, [payMembershipId, canRecordPayment, dues]);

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
      navigate(`/payments/${response.data.id}/receipt`, {
        state: cameFromHistory
          ? { from: "history" }
          : { from: "member", memberId },
      });
    } catch (err) {
      setError(authorizationErrorMessage(err, "Unable to record payment."));
    } finally {
      setSubmittingPayment(false);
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
      <Link
        className="members__back"
        to={cameFromHistory ? "/payments/history" : "/members"}
      >
        <span aria-hidden="true">←</span>{" "}
        {cameFromHistory ? "Back to history" : "Back to members"}
      </Link>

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
          <header className="members__hero">
            <div className="members__hero-main">
              <div className="members__hero-title-row">
                <h2 className="members__page-title">{member.full_name}</h2>
                <span
                  className={
                    member.is_active
                      ? "members__status members__status--active"
                      : "members__status members__status--inactive"
                  }
                >
                  {member.is_active ? "Active" : "Inactive"}
                </span>
              </div>
              <p className="members__meta">
                <span>{member.member_code}</span>
                <span aria-hidden="true">·</span>
                <span>{member.phone}</span>
                <span aria-hidden="true">·</span>
                <span>Joined {member.joining_date}</span>
              </p>
            </div>
            <div className="members__actions members__actions--split">
              <div className="members__actions">
                <WhatsAppNotifyButton
                  phone={member.phone}
                  reminderId={dues[0]?.id ?? member.current_membership?.id ?? `member:${member.id}`}
                  vars={dueWhatsappVars({
                    fullName: member.full_name,
                    gymName: profile?.current_gym?.name ?? "your gym",
                    currency: profile?.current_gym?.currency_code ?? "INR",
                    amount:
                      dues[0]?.amount_outstanding ??
                      member.current_membership?.amount_outstanding,
                    planName: dues[0]?.plan_name ?? member.current_membership?.plan_name,
                    endDate: dues[0]?.end_date ?? member.current_membership?.end_date,
                  })}
                />
                {member.is_active && membershipAction.enroll && (
                  <Link className="button button--sm" to={`/members/${member.id}/enroll`}>
                    Enroll
                  </Link>
                )}
                {member.is_active && membershipAction.upgrade && (
                  <Link className="button button--sm" to={`/members/${member.id}/upgrade`}>
                    Upgrade plan
                  </Link>
                )}
                {member.is_active && membershipAction.renew && (
                  <Link className="button button--sm" to={`/members/${member.id}/renew`}>
                    Renew
                  </Link>
                )}
                {canViewMemberships && canRecordPayment && dues.length > 0 && (
                  <button
                    type="button"
                    className="button button--sm"
                    onClick={() => setShowPaymentModal(true)}
                  >
                    Record payment
                  </button>
                )}
              </div>
              {canManageMember && (
                <button
                  type="button"
                  className={
                    member.is_active ? "button button--ghost button--sm" : "button button--sm"
                  }
                  disabled={busy}
                  onClick={() => void toggleActive()}
                >
                  {member.is_active ? "Deactivate member" : "Activate member"}
                </button>
              )}
            </div>
          </header>

          {(canViewMemberships || canViewAttendance) && (
            <div className="members__summary">
              {canViewMemberships && (
                <section className="members__card">
                  <div className="members__card-head">
                    <h3>Current membership</h3>
                  </div>
                  {member.current_membership ? (
                    <dl className="members__kv">
                      <div>
                        <dt>Plan</dt>
                        <dd>{member.current_membership.plan_name}</dd>
                      </div>
                      <div>
                        <dt>Status</dt>
                        <dd>{member.current_membership.status}</dd>
                      </div>
                      <div>
                        <dt>Period</dt>
                        <dd>
                          {member.current_membership.start_date} →{" "}
                          {member.current_membership.end_date}
                        </dd>
                      </div>
                      <div>
                        <dt>Agreed</dt>
                        <dd>{member.current_membership.agreed_price}</dd>
                      </div>
                      {Number(member.current_membership.discount_amount) > 0 && (
                        <div>
                          <dt>Discount</dt>
                          <dd>{member.current_membership.discount_amount}</dd>
                        </div>
                      )}
                      {canViewPayments && (
                        <>
                          <div>
                            <dt>Payment</dt>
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
                </section>
              )}

              {canViewAttendance && (
                <section className="members__card">
                  <div className="members__card-head">
                    <h3>Attendance</h3>
                    <Link className="members__link" to="/attendance">
                      Open attendance
                    </Link>
                  </div>
                  {attendanceSummary ? (
                    <dl className="members__kv members__kv--compact">
                      <div>
                        <dt>Last visit</dt>
                        <dd>{attendanceSummary.last_visit_date ?? "—"}</dd>
                      </div>
                      <div>
                        <dt>Visits (30d)</dt>
                        <dd>{attendanceSummary.visits_last_30}</dd>
                      </div>
                      <div>
                        <dt>Visit days (30d)</dt>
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
                  {attendanceItems.length > 0 ? (
                    <div className="members__table-wrap members__table-wrap--inset">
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
                    </div>
                  ) : (
                    <p className="members__empty members__empty--tight">No recent punches.</p>
                  )}
                </section>
              )}
            </div>
          )}

          {canViewPayments && (
            <section className="members__panel">
              <h3>Payment history</h3>
              {payments.length === 0 ? (
                <p className="members__empty">No payments recorded yet.</p>
              ) : (
                <div className="members__table-wrap">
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
                            <div className="members__actions members__actions--end">
                              <Link
                                className="members__link"
                                to={`/payments/${payment.id}/receipt`}
                                state={
                                  cameFromHistory
                                    ? { from: "history" }
                                    : { from: "member", memberId: member.id }
                                }
                              >
                                Receipt
                              </Link>
                              {isOwner && payment.status === "recorded" && (
                                <button
                                  type="button"
                                  className="members__text-danger"
                                  onClick={() => setReversing(payment)}
                                >
                                  Reverse
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {showPaymentModal && canRecordPayment && dues.length > 0 && (
            <Modal title="Record payment" size="md" onClose={() => setShowPaymentModal(false)}>
              <form className="members__form members__form--modal" onSubmit={onRecordPayment}>
                <p className="members__intro">
                  Record a payment against an outstanding membership balance.
                </p>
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
                <div className="members__actions members__actions--end">
                  <button
                    className="button button--secondary"
                    type="button"
                    onClick={() => setShowPaymentModal(false)}
                  >
                    Cancel
                  </button>
                  <button className="button" type="submit" disabled={submittingPayment}>
                    {submittingPayment ? "Recording…" : "Record payment"}
                  </button>
                </div>
              </form>
            </Modal>
          )}

          {reversing && isOwner && gymId && (
            <ReversePaymentDialog
              gymId={gymId}
              payment={reversing}
              onClose={() => setReversing(null)}
              onReversed={() => {
                void reload().catch((err: unknown) => {
                  setError(authorizationErrorMessage(err, "Unable to refresh payments."));
                });
              }}
            />
          )}

          {canViewMemberships && (
            <section className="members__panel">
              <h3>Membership history</h3>
              {(member.membership_history ?? []).length === 0 ? (
                <p className="members__empty">No membership records yet.</p>
              ) : (
                <div className="members__table-wrap">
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
                          <td>
                            {row.plan_name}
                            {row.supersedes_membership_id && (
                              <small className="members__muted" data-testid="upgrade-note">
                                {" "}
                                · upgraded
                                {Number(row.upgrade_credit_amount ?? "0") > 0
                                  ? ` (credit ${row.upgrade_credit_amount})`
                                  : ""}
                              </small>
                            )}
                            {row.status === "discontinued" && row.status_reason === "upgraded" && (
                              <small className="members__muted"> · replaced by upgrade</small>
                            )}
                          </td>
                          <td>{row.start_date}</td>
                          <td>{row.end_date}</td>
                          <td>{row.agreed_price}</td>
                          {canViewPayments && <td>{row.amount_outstanding ?? "—"}</td>}
                          <td>{row.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </>
      )}
    </section>
  );
}
