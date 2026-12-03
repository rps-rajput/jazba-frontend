import { useEffect, useState, type FormEvent } from "react";

import type { ToastTone } from "../../components/Toast";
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
  commercialStatusClass,
  newIdempotencyKey,
  titleBillingInterval,
  titleCommercialStatus,
} from "./platformBillingDisplay";

type Props = {
  gymId: string;
  subscription: PlatformGymSubscription | null;
  onChanged: () => void;
  onToast?: (message: string, tone?: ToastTone) => void;
};

export function PlatformSubscriptionPanel({
  gymId,
  subscription,
  onChanged,
  onToast,
}: Props) {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [planId, setPlanId] = useState("");
  const [interval, setInterval] = useState<"monthly" | "quarterly">("monthly");
  const [reason, setReason] = useState("");
  const [actionReason, setActionReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
  const planName =
    plans.find((plan) => plan.id === subscription?.subscription_plan_id)?.name ??
    (subscription?.subscription_plan_id
      ? `${subscription.subscription_plan_id.slice(0, 8)}…`
      : "—");
  const nextPlanName =
    plans.find((plan) => plan.id === subscription?.next_subscription_plan_id)?.name ??
    (subscription?.next_subscription_plan_id
      ? `${subscription.next_subscription_plan_id.slice(0, 8)}…`
      : null);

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
    try {
      await putPlatformGymSubscription(gymId, {
        subscription_plan_id: planId,
        billing_interval: interval,
        reason: reason.trim(),
      });
      onToast?.(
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

  async function runLifecycle(kind: "trial" | "paid" | "renew") {
    if (!reasonIsValid(actionReason)) {
      setError("A non-empty reason is required for this action.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      if (kind === "trial") {
        await activatePlatformGymTrial(gymId, {
          reason: actionReason.trim(),
          idempotency_key: newIdempotencyKey("trial"),
        });
        onToast?.("Trial activated.");
      } else if (kind === "paid") {
        const result = await activatePlatformGymPaid(gymId, {
          reason: actionReason.trim(),
          idempotency_key: newIdempotencyKey("paid"),
        });
        if (result.data.idempotent_replay) {
          onToast?.("Paid activation replayed (idempotent).");
        } else if (result.data.invoice) {
          onToast?.(
            `Paid period started. Invoice ${result.data.invoice.invoice_number} issued.`,
          );
        } else {
          onToast?.("Paid period started. Period open — invoice pending period end.");
        }
      } else {
        const result = await renewPlatformGymSubscription(gymId, {
          reason: actionReason.trim(),
          idempotency_key: newIdempotencyKey("renew"),
        });
        if (result.data.idempotent_replay) {
          onToast?.("Renewal replayed (idempotent).");
        } else if (result.data.invoice) {
          onToast?.(`Renewed. Invoice ${result.data.invoice.invoice_number} issued.`);
        } else {
          onToast?.("Renewed. New period open — invoice pending period end.");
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
    <section className="platform__form-section">
      <h3 className="platform__form-section-title">Commercial subscription</h3>
      <p className="platform__muted">
        Commercial status is independent of operational gym active/suspended status. An active
        commercial period does not mean the latest invoice is paid.
      </p>

      <dl className="platform__detail-grid">
        <div>
          <dt>Commercial status</dt>
          <dd>
            <span className={commercialStatusClass(status)}>
              {titleCommercialStatus(status)}
            </span>
          </dd>
        </div>
        <div>
          <dt>Current plan</dt>
          <dd>{planName}</dd>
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
            {nextPlanName
              ? `${nextPlanName} · ${titleBillingInterval(
                  subscription?.next_billing_interval,
                )} from ${subscription?.next_assignment_effective_from ?? "—"}`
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

      <form className="platform__dialog" onSubmit={(event) => void onAssign(event)}>
        <h4 className="platform__form-section-title">{assignLabel}</h4>
        <div className="platform__form-grid">
          <div className="platform__field">
            <label htmlFor="sub-plan">
              Plan <span className="platform__required" aria-hidden="true">*</span>
            </label>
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
          <div className="platform__field platform__field--full">
            <label htmlFor="sub-reason">
              Reason <span className="platform__required" aria-hidden="true">*</span>
            </label>
            <textarea
              id="sub-reason"
              required
              rows={2}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </div>
        </div>
        <div className="platform__actions platform__actions--end">
          <button className="button" type="submit" disabled={busy}>
            {busy ? "Saving…" : "Save assignment"}
          </button>
        </div>
      </form>

      <div className="platform__dialog">
        <h4 className="platform__form-section-title">Lifecycle actions</h4>
        <div className="platform__field">
          <label htmlFor="life-reason">
            Reason <span className="platform__required" aria-hidden="true">*</span>
          </label>
          <textarea
            id="life-reason"
            rows={2}
            value={actionReason}
            onChange={(event) => setActionReason(event.target.value)}
          />
        </div>
        <div className="platform__actions">
          <button
            className="button button--ghost"
            type="button"
            disabled={busy || status !== "configured"}
            onClick={() => void runLifecycle("trial")}
          >
            Activate trial
          </button>
          <button
            className="button"
            type="button"
            disabled={busy || (status !== "configured" && status !== "trialing")}
            onClick={() => void runLifecycle("paid")}
          >
            Activate paid period
          </button>
          <button
            className="button button--ghost"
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
    </section>
  );
}
