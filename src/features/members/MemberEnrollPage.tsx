import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { localDateInZone } from "../../lib/gymTime";
import { fetchMember } from "../../services/memberService";
import { enrollMembership, renewMembership } from "../../services/membershipService";
import { listPlans } from "../../services/planService";
import type { Member, MembershipSummary } from "../../types/members";
import type { MembershipPlan } from "../../types/plans";
import { authorizationErrorMessage } from "../auth/authorizationMessage";
import { useAuth } from "../auth/useAuth";
import { usePermission } from "../auth/usePermission";
import { addDaysIso, latestMembership, liveMemberships } from "./membershipFlow";

import "./MembersPage.scss";

export type MembershipOperationMode = "enroll" | "renew";

type Props = {
  mode: MembershipOperationMode;
};

/**
 * Enroll starts a first (or lapsed) membership; Renew continues after the
 * current one ends. Switching plans mid-term is a separate Upgrade flow.
 */
export function MemberEnrollPage({ mode }: Props) {
  const { memberId } = useParams<{ memberId: string }>();
  const { profile } = useAuth();
  const gymId = profile?.current_gym?.id;
  const timeZone = profile?.current_gym?.timezone ?? "Asia/Kolkata";
  const canUpgrade = usePermission("memberships.enroll");
  const navigate = useNavigate();
  const isRenew = mode === "renew";

  const [member, setMember] = useState<Member | null>(null);
  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [planId, setPlanId] = useState("");
  const [startDate, setStartDate] = useState(() => localDateInZone(timeZone));
  const [discount, setDiscount] = useState("0.00");
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const live = useMemo(() => (member ? liveMemberships(member) : []), [member]);
  const latest = useMemo(() => (member ? latestMembership(member) : null), [member]);
  // Enroll never overlaps a live plan; those members use Upgrade plan instead.
  const hasLiveBlockingEnroll = !isRenew && live.length > 0;

  /** Plans the server would reject as "already enrolled" for the chosen start. */
  const blockedPlanIds = useMemo(() => {
    const ids = new Set<string>();
    for (const row of live) {
      if (!row.plan_id) continue;
      if (row.status === "upcoming" || startDate <= row.end_date) ids.add(row.plan_id);
    }
    return ids;
  }, [live, startDate]);

  const overlappingLive: MembershipSummary | undefined = live.find(
    (row) => startDate <= row.end_date,
  );

  useEffect(() => {
    if (!gymId || !memberId) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoadFailed(false);
    Promise.all([
      fetchMember(gymId, memberId, controller.signal),
      listPlans(gymId, { page: 1, pageSize: 100 }, controller.signal),
    ])
      .then(([memberResponse, plansResponse]) => {
        const loaded = memberResponse.data;
        setMember(loaded);
        const activePlans = plansResponse.data.items.filter((plan) => plan.is_active);
        setPlans(activePlans);
        const today = localDateInZone(timeZone);
        const last = latestMembership(loaded);
        let nextStart = today;
        if (isRenew && last) {
          const afterEnd = addDaysIso(last.end_date, 1);
          nextStart = afterEnd > today ? afterEnd : today;
        }
        setStartDate(nextStart);
        const liveRows = liveMemberships(loaded);
        const blocked = new Set(
          liveRows
            .filter(
              (row) => row.plan_id && (row.status === "upcoming" || nextStart <= row.end_date),
            )
            .map((row) => row.plan_id as string),
        );
        const preferred =
          isRenew && last?.plan_id
            ? activePlans.find((plan) => plan.id === last.plan_id && !blocked.has(plan.id))
            : undefined;
        const first = preferred ?? activePlans.find((plan) => !blocked.has(plan.id));
        if (first) setPlanId(first.id);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setLoadFailed(true);
        setMember(null);
        setPlans([]);
        setError(
          authorizationErrorMessage(
            err,
            isRenew ? "Unable to load renewal form." : "Unable to load enrollment form.",
          ),
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [gymId, memberId, isRenew, timeZone]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!gymId || !memberId || !planId || !member?.is_active) return;
    if (isRenew && !latest) return;
    setSubmitting(true);
    setError(null);
    try {
      if (isRenew && latest) {
        await renewMembership(gymId, latest.id, {
          plan_id: planId,
          start_date: startDate,
          discount_amount: discount.trim() || "0.00",
        });
      } else {
        await enrollMembership(gymId, {
          member_id: memberId,
          plan_id: planId,
          start_date: startDate,
          discount_amount: discount.trim() || "0.00",
        });
      }
      navigate(`/members/${memberId}`, { replace: true });
    } catch (err) {
      setError(
        authorizationErrorMessage(
          err,
          isRenew ? "Unable to renew membership." : "Unable to enroll member.",
        ),
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (!gymId || !memberId) {
    return (
      <section className="members">
        <h2>{isRenew ? "Renew membership" : "Enroll member"}</h2>
        <p className="members__empty">Member not found.</p>
      </section>
    );
  }

  const planBlocked = Boolean(planId) && blockedPlanIds.has(planId);
  const formReady =
    Boolean(member?.is_active) &&
    plans.length > 0 &&
    !loadFailed &&
    !hasLiveBlockingEnroll &&
    (!isRenew || Boolean(latest));

  return (
    <section className="members">
      <Link className="members__back" to={`/members/${memberId}`}>
        <span aria-hidden="true">←</span> Back to member
      </Link>
      <h2 className="members__page-title">
        {isRenew ? "Renew membership" : "Enroll member"}
      </h2>
      <p className="members__intro">
        {member
          ? isRenew
            ? `Continue ${member.full_name} (${member.member_code}) after the current plan ends.`
            : `Enroll ${member.full_name} (${member.member_code}) into a plan.`
          : "Select a plan and start date."}
      </p>

      {error && <p className="members__error">{error}</p>}
      {loading && <p className="members__muted">Loading…</p>}

      {!loading && loadFailed && (
        <p className="members__empty">
          Unable to load {isRenew ? "renewal" : "enrollment"}.{" "}
          <Link className="members__link" to={`/members/${memberId}`}>
            Back to member
          </Link>
        </p>
      )}

      {!loading && member && !member.is_active && (
        <p className="members__empty">
          Inactive members cannot enroll or renew. Activate the member first.{" "}
          <Link className="members__link" to={`/members/${memberId}`}>
            Back to member
          </Link>
        </p>
      )}

      {!loading && member?.is_active && hasLiveBlockingEnroll && (
        <div className="members__warn" data-testid="enroll-already-enrolled">
          {member.full_name} is already enrolled in {live[0].plan_name} (
          {live[0].start_date} → {live[0].end_date}).{" "}
          {canUpgrade ? (
            <Link className="members__link" to={`/members/${memberId}/upgrade`}>
              Upgrade plan
            </Link>
          ) : (
            <Link className="members__link" to={`/members/${memberId}`}>
              Back to member
            </Link>
          )}
        </div>
      )}

      {!loading && member?.is_active && plans.length === 0 && !loadFailed && (
        <p className="members__empty">
          No active plans are available. Create or reactivate a plan first.{" "}
          <Link className="members__link" to="/plans">
            Open plans
          </Link>
        </p>
      )}

      {!loading && isRenew && member?.is_active && !latest && !loadFailed && (
        <p className="members__empty">
          No membership is available to renew. Enroll the member first.{" "}
          <Link className="members__link" to={`/members/${memberId}`}>
            Back to member
          </Link>
        </p>
      )}

      {!loading && formReady && (
        <form className="members__form" onSubmit={onSubmit}>
          {isRenew && latest && (
            <p className="members__muted" data-testid="renew-from">
              Renewing {latest.plan_name} · {latest.start_date} → {latest.end_date} (
              {latest.status})
            </p>
          )}
          <div className="members__field">
            <label htmlFor="enroll-plan">Plan</label>
            <select
              id="enroll-plan"
              required
              value={planId}
              onChange={(event) => setPlanId(event.target.value)}
            >
              {plans.map((plan) => (
                <option key={plan.id} value={plan.id} disabled={blockedPlanIds.has(plan.id)}>
                  {plan.name} · {plan.currency_code} {plan.price}
                  {blockedPlanIds.has(plan.id) ? " · already enrolled" : ""}
                </option>
              ))}
            </select>
          </div>
          <div className="members__field">
            <label htmlFor="enroll-start">Start date</label>
            <input
              id="enroll-start"
              type="date"
              required
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
            />
          </div>
          {isRenew && overlappingLive && (
            <p className="members__warn" data-testid="renew-overlap-hint">
              This starts before the current plan ends ({overlappingLive.end_date}).{" "}
              {canUpgrade ? (
                <>
                  To switch plans now, use{" "}
                  <Link className="members__link" to={`/members/${memberId}/upgrade`}>
                    Upgrade plan
                  </Link>
                  .
                </>
              ) : (
                "Pick a start date after it ends."
              )}
            </p>
          )}
          <div className="members__field">
            <label htmlFor="enroll-discount">Discount (INR)</label>
            <input
              id="enroll-discount"
              value={discount}
              onChange={(event) => setDiscount(event.target.value)}
            />
          </div>
          <div className="members__actions members__actions--end">
            <Link className="button button--secondary" to={`/members/${memberId}`}>
              Cancel
            </Link>
            <button
              className="button"
              type="submit"
              disabled={submitting || !planId || planBlocked || Boolean(isRenew && overlappingLive)}
            >
              {submitting ? "Saving…" : isRenew ? "Renew" : "Enroll"}
            </button>
          </div>
        </form>
      )}

      {member?.current_membership && (
        <div className="members__panel">
          <h3>Current membership</h3>
          <CurrentCard membership={member.current_membership} />
        </div>
      )}
    </section>
  );
}

function CurrentCard({ membership }: { membership: MembershipSummary }) {
  return (
    <dl className="members__grid">
      <div>
        <dt>Plan</dt>
        <dd>{membership.plan_name}</dd>
      </div>
      <div>
        <dt>Status</dt>
        <dd>{membership.status}</dd>
      </div>
      <div>
        <dt>Dates</dt>
        <dd>
          {membership.start_date} → {membership.end_date}
        </dd>
      </div>
    </dl>
  );
}
