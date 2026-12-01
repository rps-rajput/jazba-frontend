import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { authorizationErrorMessage } from "../auth/authorizationMessage";
import { useAuth } from "../auth/useAuth";
import { ApiClientError } from "../../services/apiClient";
import { fetchMember } from "../../services/memberService";
import {
  enrollMembership,
  renewMembership,
} from "../../services/membershipService";
import { listPlans } from "../../services/planService";
import type { Member, MembershipSummary } from "../../types/members";
import type { MembershipPlan } from "../../types/plans";

import "./MembersPage.scss";

type OverlapItem = {
  id: string;
  plan_name: string;
  start_date: string;
  end_date: string;
  status: string;
  agreed_price: string;
};

export type MembershipOperationMode = "enroll" | "renew";

type Props = {
  mode: MembershipOperationMode;
};

function extractOverlaps(details: unknown[]): OverlapItem[] {
  const first = details[0] as { overlapping_memberships?: OverlapItem[] } | undefined;
  return first?.overlapping_memberships ?? [];
}

function renewCandidates(member: Member): MembershipSummary[] {
  const rows = [...(member.membership_history ?? [])];
  if (member.current_membership) {
    const exists = rows.some((row) => row.id === member.current_membership?.id);
    if (!exists) rows.unshift(member.current_membership);
  }
  return rows;
}

/** Enrollment and renewal share form UX but never share API methods or permissions. */
export function MemberEnrollPage({ mode }: Props) {
  const { memberId } = useParams<{ memberId: string }>();
  const { profile } = useAuth();
  const gymId = profile?.current_gym?.id;
  const navigate = useNavigate();
  const isRenew = mode === "renew";

  const [member, setMember] = useState<Member | null>(null);
  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [planId, setPlanId] = useState("");
  const [membershipId, setMembershipId] = useState("");
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [discount, setDiscount] = useState("0.00");
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [overlaps, setOverlaps] = useState<OverlapItem[]>([]);
  const [showConfirm, setShowConfirm] = useState(false);

  const candidates = useMemo(
    () => (member ? renewCandidates(member) : []),
    [member],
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
        setMember(memberResponse.data);
        const activePlans = plansResponse.data.items.filter((plan) => plan.is_active);
        setPlans(activePlans);
        if (activePlans[0]) {
          setPlanId(activePlans[0].id);
        }
        const renewRows = renewCandidates(memberResponse.data);
        if (renewRows[0]) {
          setMembershipId(renewRows[0].id);
        }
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
  }, [gymId, memberId, isRenew]);

  async function submit(confirmOverlap: boolean) {
    if (!gymId || !memberId || !planId || !member?.is_active) return;
    if (isRenew && !membershipId) return;
    setSubmitting(true);
    setError(null);
    try {
      if (isRenew) {
        await renewMembership(gymId, membershipId, {
          plan_id: planId,
          start_date: startDate,
          discount_amount: discount.trim() || "0.00",
          confirm_overlap: confirmOverlap,
        });
      } else {
        await enrollMembership(gymId, {
          member_id: memberId,
          plan_id: planId,
          start_date: startDate,
          discount_amount: discount.trim() || "0.00",
          confirm_overlap: confirmOverlap,
        });
      }
      navigate(`/members/${memberId}`, { replace: true });
    } catch (err) {
      if (err instanceof ApiClientError && err.code === "MEMBERSHIP_OVERLAP") {
        setOverlaps(extractOverlaps(err.details));
        setShowConfirm(true);
        setError(err.message);
      } else {
        setShowConfirm(false);
        setError(
          authorizationErrorMessage(
            err,
            isRenew ? "Unable to renew membership." : "Unable to enroll member.",
          ),
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await submit(false);
  }

  if (!gymId || !memberId) {
    return (
      <section className="members">
        <h2>{isRenew ? "Renew membership" : "Enroll member"}</h2>
        <p className="members__empty">Member not found.</p>
      </section>
    );
  }

  const formReady =
    Boolean(member?.is_active) &&
    plans.length > 0 &&
    !loadFailed &&
    (!isRenew || Boolean(membershipId));

  return (
    <section className="members">
      <h2>{isRenew ? "Renew membership" : "Enroll member"}</h2>
      <p className="members__intro">
        {member
          ? isRenew
            ? `Renew a membership for ${member.full_name} (${member.member_code}).`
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

      {!loading && member?.is_active && plans.length === 0 && !loadFailed && (
        <p className="members__empty">
          No active plans are available. Create or reactivate a plan first.{" "}
          <Link className="members__link" to="/plans">
            Open plans
          </Link>
        </p>
      )}

      {!loading && isRenew && member?.is_active && candidates.length === 0 && !loadFailed && (
        <p className="members__empty">
          No membership is available to renew. Enroll the member first.{" "}
          <Link className="members__link" to={`/members/${memberId}`}>
            Back to member
          </Link>
        </p>
      )}

      {!loading && formReady && (
        <form className="members__form" onSubmit={onSubmit}>
          {isRenew && (
            <div className="members__field">
              <label htmlFor="renew-membership">Membership to renew</label>
              <select
                id="renew-membership"
                required
                value={membershipId}
                onChange={(event) => setMembershipId(event.target.value)}
              >
                {candidates.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.plan_name} · {row.start_date} → {row.end_date} · {row.status}
                  </option>
                ))}
              </select>
            </div>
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
                <option key={plan.id} value={plan.id}>
                  {plan.name} · {plan.currency_code} {plan.price}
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
          <div className="members__field">
            <label htmlFor="enroll-discount">Discount (INR)</label>
            <input
              id="enroll-discount"
              value={discount}
              onChange={(event) => setDiscount(event.target.value)}
            />
          </div>
          <button
            className="members__submit"
            type="submit"
            disabled={submitting || !planId || (isRenew && !membershipId)}
          >
            {submitting ? "Saving…" : isRenew ? "Renew" : "Enroll"}
          </button>
          <Link className="members__link" to={`/members/${memberId}`}>
            Cancel
          </Link>
        </form>
      )}

      {showConfirm && overlaps.length > 0 && formReady && (
        <div className="members__panel" role="dialog" aria-modal="true">
          <h3>Confirm replacement</h3>
          <p className="members__intro">
            These upcoming/active memberships will be discontinued. Suspended rows are not changed.
          </p>
          <table className="members__table">
            <thead>
              <tr>
                <th>Plan</th>
                <th>Status</th>
                <th>Start</th>
                <th>End</th>
                <th>Agreed</th>
              </tr>
            </thead>
            <tbody>
              {overlaps.map((row) => (
                <tr key={row.id}>
                  <td>{row.plan_name}</td>
                  <td>{row.status}</td>
                  <td>{row.start_date}</td>
                  <td>{row.end_date}</td>
                  <td>{row.agreed_price}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="members__actions">
            <button
              type="button"
              className="members__submit"
              disabled={submitting}
              onClick={() => submit(true)}
            >
              {isRenew ? "Confirm and renew" : "Confirm and enroll"}
            </button>
            <button
              type="button"
              className="members__button"
              disabled={submitting}
              onClick={() => setShowConfirm(false)}
            >
              Cancel
            </button>
          </div>
        </div>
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
