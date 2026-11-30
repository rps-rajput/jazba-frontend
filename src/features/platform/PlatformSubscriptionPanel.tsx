import { useEffect, useState, type FormEvent } from "react";

import { ApiClientError } from "../../services/apiClient";
import {
  activatePlatformGymPaid,
  activatePlatformGymTrial,
  fetchSubscriptionPlans,
  putPlatformGymSubscription,
  renewPlatformGymSubscription,
  type PlatformGymSubscription,
  type SubscriptionPlan,
} from "../../services/platformService";
import { reasonIsValid } from "./platformDisplay";
import {
  newIdempotencyKey,
  titleBillingInterval,
  titleCommercialStatus,
} from "./platformBillingDisplay";

type Props = {
  gymId: string;
  subscription: PlatformGymSubscription | null;
  onChanged: () => void;
};

export function PlatformSubscriptionPanel({ gymId, subscription, onChanged }: Props) {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [planId, setPlanId] = useState("");
  const [interval, setInterval] = useState<"monthly" | "quarterly">("monthly");
  const [reason, setReason] = useState("");
  const [actionReason, setActionReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchSubscriptionPlans({ activeOnly: true }, controller.signal)
      .then((response) => {
        setPlans(response.data.items);
        setPlanId((current) => current || response.data.items[0]?.id || "");
      })
      .catch(() => {
        /* assign form still usable if plans fail separately */
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (subscription?.subscription_plan_id) {
      setPlanId(subscription.subscription_plan_id);
    }
    if (
      subscription?.billing_interval === "monthly" ||
      subscription?.billing_interval === "quarterly"
    ) {
      setInterval(subscription.billing_interval);
    }
  }, [subscription?.subscription_plan_id, subscription?.billing_interval]);

  const status = subscription?.status ?? null;
  const hasPaidPeriod = Boolean(subscription?.current_period_start_date);
  const assignLabel = hasPaidPeriod
    ? "Schedule next-period plan / interval"
    : subscription
      ? "Update current assignment"
      : "Assign plan / interval";

  async function onAssign(event: FormEvent) {
    event.preventDefault();
    if (!reasonIsValid(reason)) {
      setError("A non-empty reason is required.");
      return;
    }
    if (!planId) {
      setError("Select a subscription plan.");
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await putPlatformGymSubscription(gymId, {
        subscription_plan_id: planId,
        billing_interval: interval,
        reason: reason.trim(),
      });
      setMessage(
        hasPaidPeriod
          ? "Next-period assignment scheduled."
          : "Subscription assignment saved.",
      );
      setReason("");
      onChanged();
    } catch (err: unknown) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to save assignment.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function runLifecycle(
    kind: "trial" | "paid" | "renew",
  ) {
    if (!reasonIsValid(actionReason)) {
      setError("A non-empty reason is required for this action.");
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      if (kind === "trial") {
        await activatePlatformGymTrial(gymId, {
          reason: actionReason.trim(),
          idempotency_key: newIdempotencyKey("trial"),
        });
        setMessage("Trial activated.");
      } else if (kind === "paid") {
        const result = await activatePlatformGymPaid(gymId, {
          reason: actionReason.trim(),
          idempotency_key: newIdempotencyKey("paid"),
        });
        if (result.data.idempotent_replay) {
          setMessage("Paid activation replayed (idempotent).");
        } else if (result.data.invoice) {
          setMessage(
            `Paid period started. Invoice ${result.data.invoice.invoice_number} issued.`,
          );
        } else {
          setMessage(
            "Paid period started. Period open — invoice pending period end.",
          );
        }
      } else {
        const result = await renewPlatformGymSubscription(gymId, {
          reason: actionReason.trim(),
          idempotency_key: newIdempotencyKey("renew"),
        });
        if (result.data.idempotent_replay) {
          setMessage("Renewal replayed (idempotent).");
        } else if (result.data.invoice) {
          setMessage(
            `Renewed. Invoice ${result.data.invoice.invoice_number} issued.`,
          );
        } else {
          setMessage(
            "Renewed. New period open — invoice pending period end.",
          );
        }
      }
      setActionReason("");
      onChanged();
    } catch (err: unknown) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to update subscription lifecycle.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <h3>Commercial subscription</h3>
      <p className="platform__muted">
        Commercial status is independent of operational gym active/suspended status. An active
        commercial period does not mean the latest invoice is paid.
      </p>

      <dl className="members__grid">
        <div>
          <dt>Commercial status</dt>
          <dd>{titleCommercialStatus(status)}</dd>
        </div>
        <div>
          <dt>Current plan ID</dt>
          <dd>{subscription?.subscription_plan_id ?? "—"}</dd>
        </div>
        <div>
          <dt>Current interval</dt>
          <dd>{titleBillingInterval(subscription?.billing_interval)}</dd>
        </div>
        <div>
          <dt>Current period</dt>
          <dd>
            {subscription?.current_period_start_date && subscription.current_period_end_date
              ? `${subscription.current_period_start_date} → ${subscription.current_period_end_date}`
              : "—"}
            {subscription?.paid_period_expired ? " · paid period ended" : ""}
          </dd>
        </div>
        <div>
          <dt>Scheduled next plan</dt>
          <dd>
            {subscription?.next_subscription_plan_id
              ? `${subscription.next_subscription_plan_id.slice(0, 8)}… · ${titleBillingInterval(
                  subscription.next_billing_interval,
                )} from ${subscription.next_assignment_effective_from ?? "—"}`
              : "None"}
          </dd>
        </div>
        <div>
          <dt>Trial</dt>
          <dd>
            {subscription?.trial_started_at
              ? `${subscription.trial_started_at} → ${subscription.trial_ends_at ?? "—"}`
              : "—"}
            {subscription?.trial_expired ? " · trial ended" : ""}
          </dd>
        </div>
      </dl>
      <p className="platform__muted">
        Trial end, paid-period end, and invoice overdue are independent visibility flags.
        They do not change operational gym status or block access.
      </p>

      {error && <p className="platform__error">{error}</p>}
      {message && <p className="platform__ok">{message}</p>}

      <form className="platform__dialog" onSubmit={(event) => void onAssign(event)}>
        <h4>{assignLabel}</h4>
        <div className="platform__field">
          <label htmlFor="sub-plan">Plan</label>
          <select
            id="sub-plan"
            value={planId}
            onChange={(event) => setPlanId(event.target.value)}
            required
          >
            <option value="" disabled>
              Select plan
            </option>
            {plans.map((plan) => (
              <option key={plan.id} value={plan.id}>
                {plan.name}
              </option>
            ))}
          </select>
        </div>
        <div className="platform__field">
          <label htmlFor="sub-interval">Billing interval</label>
          <select
            id="sub-interval"
            value={interval}
            onChange={(event) =>
              setInterval(event.target.value as "monthly" | "quarterly")
            }
          >
            <option value="monthly">Monthly</option>
            <option value="quarterly">Quarterly</option>
          </select>
        </div>
        <div className="platform__field">
          <label htmlFor="sub-reason">Reason</label>
          <textarea
            id="sub-reason"
            required
            rows={2}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
        </div>
        <button className="platform__button" type="submit" disabled={busy}>
          {busy ? "Saving…" : "Save assignment"}
        </button>
      </form>

      <div className="platform__dialog">
        <h4>Lifecycle actions</h4>
        <div className="platform__field">
          <label htmlFor="life-reason">Reason</label>
          <textarea
            id="life-reason"
            rows={2}
            value={actionReason}
            onChange={(event) => setActionReason(event.target.value)}
          />
        </div>
        <div className="platform__actions">
          <button
            className="platform__button platform__button--ghost"
            type="button"
            disabled={busy || status !== "configured"}
            onClick={() => void runLifecycle("trial")}
          >
            Activate trial
          </button>
          <button
            className="platform__button"
            type="button"
            disabled={busy || (status !== "configured" && status !== "trialing")}
            onClick={() => void runLifecycle("paid")}
          >
            Activate paid period
          </button>
          <button
            className="platform__button platform__button--ghost"
            type="button"
            disabled={busy || status !== "active"}
            onClick={() => void runLifecycle("renew")}
          >
            Renew next period
          </button>
        </div>
        <p className="platform__note">
          Under M4 period-end mode, activate/renew open a commercial period without issuing
          the period invoice immediately (invoice pending period end). M3 live mode still
          issues an invoice in the same transaction. Confirm the reason before submitting.
        </p>
      </div>
    </div>
  );
}
