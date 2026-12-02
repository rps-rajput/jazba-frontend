import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { ApiClientError } from "../../services/apiClient";
import { fetchMember } from "../../services/memberService";
import {
  previewUpgrade,
  upgradeMembership,
  type UpgradeQuote,
} from "../../services/membershipService";
import { listPlans } from "../../services/planService";
import type { Member } from "../../types/members";
import type { MembershipPlan } from "../../types/plans";
import { authorizationErrorMessage } from "../auth/authorizationMessage";
import { useAuth } from "../auth/useAuth";
import { usePermission } from "../auth/usePermission";
import { isUpgradeTarget, liveMemberships } from "./membershipFlow";

import "./MembersPage.scss";

function money(value: string, currency: string): string {
  return `${currency} ${Number(value).toFixed(2)}`;
}

/** Mid-term switch to a higher plan; unused days of the old plan become credit. */
export function MemberUpgradePage() {
  const { memberId } = useParams<{ memberId: string }>();
  const { profile } = useAuth();
  const gymId = profile?.current_gym?.id;
  const currency = profile?.current_gym?.currency_code ?? "INR";
  const canRecordPayment = usePermission("payments.record");
  const navigate = useNavigate();

  const [member, setMember] = useState<Member | null>(null);
  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [planId, setPlanId] = useState("");
  const [extraDiscount, setExtraDiscount] = useState("0.00");
  const [creditOverride, setCreditOverride] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quote, setQuote] = useState<UpgradeQuote | null>(null);
  const [quoteError, setQuoteError] = useState<{ code: string; message: string } | null>(null);
  const [quoting, setQuoting] = useState(false);

  const live = useMemo(() => (member ? liveMemberships(member) : []), [member]);
  const current = live[0] ?? null;
  const targets = useMemo(
    () => (current ? plans.filter((plan) => isUpgradeTarget(current, plan)) : []),
    [current, plans],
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
        setPlans(plansResponse.data.items.filter((plan) => plan.is_active));
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setLoadFailed(true);
        setMember(null);
        setPlans([]);
        setError(authorizationErrorMessage(err, "Unable to load upgrade form."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [gymId, memberId]);

  // Default to the first upgrade target once known.
  useEffect(() => {
    if (!planId && targets[0]) setPlanId(targets[0].id);
  }, [planId, targets]);

  // Live settlement preview from the server (same math as the final upgrade).
  useEffect(() => {
    if (!gymId || !current || !planId) {
      setQuote(null);
      return;
    }
    const controller = new AbortController();
    setQuoting(true);
    setQuoteError(null);
    previewUpgrade(
      gymId,
      current.id,
      {
        planId,
        discountAmount: extraDiscount.trim() || undefined,
        creditOverride: creditOverride.trim() || undefined,
      },
      controller.signal,
    )
      .then((response) => {
        setQuote(response.data);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setQuote(null);
        if (err instanceof ApiClientError) {
          setQuoteError({ code: err.code, message: err.message });
        } else {
          setQuoteError({ code: "UNKNOWN", message: "Unable to calculate the upgrade." });
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setQuoting(false);
      });
    return () => controller.abort();
  }, [gymId, current, planId, extraDiscount, creditOverride]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!gymId || !memberId || !current || !planId || !quote) return;
    setSubmitting(true);
    setError(null);
    try {
      const response = await upgradeMembership(gymId, current.id, {
        plan_id: planId,
        discount_amount: extraDiscount.trim() || "0.00",
        credit_override: creditOverride.trim() || undefined,
      });
      const toPay = Number(quote.amount_to_pay);
      navigate(
        canRecordPayment && toPay > 0
          ? `/members/${memberId}?pay=${response.data.id}`
          : `/members/${memberId}`,
        { replace: true },
      );
    } catch (err) {
      setError(authorizationErrorMessage(err, "Unable to upgrade plan."));
    } finally {
      setSubmitting(false);
    }
  }

  if (!gymId || !memberId) {
    return (
      <section className="members">
        <h2>Upgrade plan</h2>
        <p className="members__empty">Member not found.</p>
      </section>
    );
  }

  const ready = Boolean(member?.is_active) && Boolean(current) && !loadFailed;

  return (
    <section className="members">
      <Link className="members__back" to={`/members/${memberId}`}>
        <span aria-hidden="true">←</span> Back to member
      </Link>
      <h2 className="members__page-title">Upgrade plan</h2>
      <p className="members__intro">
        {member
          ? `Switch ${member.full_name} (${member.member_code}) to a higher plan starting today. Unused days on the current plan are credited.`
          : "Choose the new plan."}
      </p>

      {error && <p className="members__error">{error}</p>}
      {loading && <p className="members__muted">Loading…</p>}

      {!loading && member && !member.is_active && (
        <p className="members__empty">Inactive members cannot be upgraded.</p>
      )}

      {!loading && member?.is_active && !current && !loadFailed && (
        <p className="members__empty">
          There is no active or upcoming plan to upgrade. Use{" "}
          <Link className="members__link" to={`/members/${memberId}/renew`}>
            Renew
          </Link>{" "}
          or{" "}
          <Link className="members__link" to={`/members/${memberId}/enroll`}>
            Enroll
          </Link>
          .
        </p>
      )}

      {!loading && ready && targets.length === 0 && (
        <p className="members__empty">
          No higher-priced or longer plan is available. To move to a cheaper plan, let{" "}
          {current?.plan_name} end and renew.
        </p>
      )}

      {!loading && ready && current && targets.length > 0 && (
        <form className="members__form" onSubmit={onSubmit}>
          <p className="members__muted" data-testid="upgrade-from">
            Current: {current.plan_name} · {current.start_date} → {current.end_date} (
            {current.status})
          </p>
          <div className="members__field">
            <label htmlFor="upgrade-plan">New plan</label>
            <select
              id="upgrade-plan"
              required
              value={planId}
              onChange={(event) => setPlanId(event.target.value)}
            >
              {targets.map((plan) => (
                <option key={plan.id} value={plan.id}>
                  {plan.name} · {plan.currency_code} {plan.price}
                </option>
              ))}
            </select>
          </div>
          <div className="members__field">
            <label htmlFor="upgrade-discount">Extra discount ({currency})</label>
            <input
              id="upgrade-discount"
              value={extraDiscount}
              onChange={(event) => setExtraDiscount(event.target.value)}
            />
          </div>
          {quote?.can_override_credit && (
            <div className="members__field">
              <label htmlFor="upgrade-credit">
                Credit override ({currency}, optional, can only lower)
              </label>
              <input
                id="upgrade-credit"
                inputMode="decimal"
                placeholder={quote.credit_computed}
                value={creditOverride}
                onChange={(event) => setCreditOverride(event.target.value)}
              />
            </div>
          )}

          {quoteError && (
            <div className="members__warn" data-testid="upgrade-blocked">
              {quoteError.message}
              {quoteError.code === "UPGRADE_BLOCKED_PENDING_DUES" && canRecordPayment && (
                <>
                  {" "}
                  <Link className="members__link" to={`/members/${memberId}?pay=${current.id}`}>
                    Record payment
                  </Link>
                </>
              )}
            </div>
          )}

          {quote && !quoteError && (
            <dl className="members__settlement" data-testid="upgrade-settlement">
              <div>
                <dt>{quote.old_membership.plan_name} paid</dt>
                <dd>{money(quote.old_membership.amount_paid, currency)}</dd>
              </div>
              <div>
                <dt>
                  Used {quote.old_membership.used_days} of {quote.old_membership.total_days} days
                </dt>
                <dd>{money(quote.old_membership.used_value, currency)}</dd>
              </div>
              <div>
                <dt>Credit for {quote.old_membership.unused_days} unused days</dt>
                <dd data-testid="upgrade-credit">{money(quote.credit_applied, currency)}</dd>
              </div>
              <div>
                <dt>{quote.new_plan.name} price</dt>
                <dd>{money(quote.base_price, currency)}</dd>
              </div>
              {Number(quote.extra_discount) > 0 && (
                <div>
                  <dt>Extra discount</dt>
                  <dd>− {money(quote.extra_discount, currency)}</dd>
                </div>
              )}
              <div className="members__settlement-total">
                <dt>To pay now</dt>
                <dd data-testid="upgrade-to-pay">{money(quote.amount_to_pay, currency)}</dd>
              </div>
            </dl>
          )}
          {quoting && !quote && !quoteError && (
            <p className="members__muted">Calculating…</p>
          )}

          <div className="members__actions members__actions--end">
            <Link className="button button--secondary" to={`/members/${memberId}`}>
              Cancel
            </Link>
            <button
              className="button"
              type="submit"
              disabled={submitting || !planId || !quote || Boolean(quoteError)}
            >
              {submitting ? "Saving…" : "Upgrade plan"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
