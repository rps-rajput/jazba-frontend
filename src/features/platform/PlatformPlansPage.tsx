import { useEffect, useState, type FormEvent } from "react";

import { ApiClientError } from "../../services/apiClient";
import {
  createGymPricingOverride,
  createPricingRule,
  createSubscriptionPlan,
  fetchPricingRules,
  fetchSubscriptionPlans,
  type PricingRule,
  type SubscriptionPlan,
} from "../../services/platformService";

export function PlatformPlansPage() {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [rules, setRules] = useState<PricingRule[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const [planName, setPlanName] = useState("");
  const [onboardingFee, setOnboardingFee] = useState("");
  const [threshold, setThreshold] = useState("100");
  const [monthlyFixed, setMonthlyFixed] = useState("");
  const [quarterlyFixed, setQuarterlyFixed] = useState("");
  const [monthlyRate, setMonthlyRate] = useState("");
  const [quarterlyRate, setQuarterlyRate] = useState("");
  const [overrideGymId, setOverrideGymId] = useState("");
  const [overrideReason, setOverrideReason] = useState("");

  async function reload() {
    setLoading(true);
    setError(null);
    try {
      const [planRes, ruleRes] = await Promise.all([
        fetchSubscriptionPlans(),
        fetchPricingRules(),
      ]);
      setPlans(planRes.data.items);
      setRules(ruleRes.data.items);
      if (!selectedPlanId && planRes.data.items[0]) {
        setSelectedPlanId(planRes.data.items[0].id);
      }
    } catch (err: unknown) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to load plans.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onCreatePlan(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    try {
      const created = await createSubscriptionPlan({
        name: planName.trim(),
        onboarding_fee: onboardingFee.trim() || null,
      });
      setMessage(`Plan “${created.data.name}” created.`);
      setPlanName("");
      setOnboardingFee("");
      setSelectedPlanId(created.data.id);
      await reload();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unable to create plan.");
    }
  }

  async function onCreateRule(event: FormEvent) {
    event.preventDefault();
    if (!selectedPlanId) {
      setError("Select a plan first.");
      return;
    }
    setError(null);
    setMessage(null);
    try {
      await createPricingRule({
        subscription_plan_id: selectedPlanId,
        name: `Rule ${new Date().toISOString().slice(0, 10)}`,
        included_member_threshold: Number(threshold),
        monthly_fixed_price: monthlyFixed,
        quarterly_fixed_price: quarterlyFixed,
        monthly_additional_member_rate: monthlyRate,
        quarterly_additional_member_rate: quarterlyRate,
        effective_from: new Date().toISOString().slice(0, 10),
      });
      setMessage("Pricing rule created (Option A). Quarterly price is independent of monthly.");
      await reload();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unable to create pricing rule.");
    }
  }

  async function onCreateOverride(event: FormEvent) {
    event.preventDefault();
    if (!selectedPlanId) {
      setError("Select a plan first.");
      return;
    }
    if (!overrideReason.trim()) {
      setError("A non-empty reason is required for gym overrides.");
      return;
    }
    setError(null);
    setMessage(null);
    try {
      await createGymPricingOverride({
        gym_id: overrideGymId.trim(),
        subscription_plan_id: selectedPlanId,
        reason: overrideReason.trim(),
        included_member_threshold: Number(threshold),
        monthly_fixed_price: monthlyFixed,
        quarterly_fixed_price: quarterlyFixed,
        monthly_additional_member_rate: monthlyRate,
        quarterly_additional_member_rate: quarterlyRate,
        effective_from: new Date().toISOString().slice(0, 10),
      });
      setMessage("Gym pricing override created. It takes precedence over the plan default.");
      setOverrideReason("");
      await reload();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unable to create override.");
    }
  }

  const planRules = rules.filter((rule) => rule.subscription_plan_id === selectedPlanId);

  return (
    <div>
      <h3>Plans & pricing</h3>
      <p className="platform__muted">
        Configure SaaS plans and Option A pricing (fixed base + overage above an inclusive
        threshold). Monthly and quarterly prices are independent. No annual billing in V1.
      </p>

      {loading && <p className="platform__muted">Loading…</p>}
      {error && <p className="platform__error">{error}</p>}
      {message && <p className="platform__ok">{message}</p>}

      <form className="platform__dialog" onSubmit={(event) => void onCreatePlan(event)}>
        <h3>Create plan</h3>
        <div className="platform__field">
          <label htmlFor="plan-name">Plan name</label>
          <input
            id="plan-name"
            required
            value={planName}
            onChange={(event) => setPlanName(event.target.value)}
          />
        </div>
        <div className="platform__field">
          <label htmlFor="plan-onboarding">Onboarding fee (optional)</label>
          <input
            id="plan-onboarding"
            value={onboardingFee}
            placeholder="2000.00"
            onChange={(event) => setOnboardingFee(event.target.value)}
          />
        </div>
        <button className="platform__button" type="submit">
          Create plan
        </button>
      </form>

      <div className="platform__field">
        <label htmlFor="selected-plan">Selected plan</label>
        <select
          id="selected-plan"
          value={selectedPlanId}
          onChange={(event) => setSelectedPlanId(event.target.value)}
        >
          <option value="">Select…</option>
          {plans.map((plan) => (
            <option key={plan.id} value={plan.id}>
              {plan.name}
              {plan.onboarding_fee ? ` · onboard ${plan.onboarding_fee}` : ""}
            </option>
          ))}
        </select>
      </div>

      <form className="platform__dialog" onSubmit={(event) => void onCreateRule(event)}>
        <h3>Add Option A pricing rule</h3>
        <div className="platform__field">
          <label htmlFor="threshold">Inclusive member threshold</label>
          <input
            id="threshold"
            required
            value={threshold}
            onChange={(event) => setThreshold(event.target.value)}
          />
        </div>
        <div className="platform__field">
          <label htmlFor="monthly-fixed">Monthly fixed price</label>
          <input
            id="monthly-fixed"
            required
            value={monthlyFixed}
            onChange={(event) => setMonthlyFixed(event.target.value)}
          />
        </div>
        <div className="platform__field">
          <label htmlFor="quarterly-fixed">Quarterly fixed price</label>
          <input
            id="quarterly-fixed"
            required
            value={quarterlyFixed}
            onChange={(event) => setQuarterlyFixed(event.target.value)}
          />
        </div>
        <div className="platform__field">
          <label htmlFor="monthly-rate">Monthly additional-member rate</label>
          <input
            id="monthly-rate"
            required
            value={monthlyRate}
            onChange={(event) => setMonthlyRate(event.target.value)}
          />
        </div>
        <div className="platform__field">
          <label htmlFor="quarterly-rate">Quarterly additional-member rate</label>
          <input
            id="quarterly-rate"
            required
            value={quarterlyRate}
            onChange={(event) => setQuarterlyRate(event.target.value)}
          />
        </div>
        <button className="platform__button" type="submit">
          Create pricing rule
        </button>
      </form>

      <form className="platform__dialog" onSubmit={(event) => void onCreateOverride(event)}>
        <h3>Gym pricing override</h3>
        <div className="platform__field">
          <label htmlFor="override-gym">Gym ID</label>
          <input
            id="override-gym"
            required
            value={overrideGymId}
            onChange={(event) => setOverrideGymId(event.target.value)}
          />
        </div>
        <div className="platform__field">
          <label htmlFor="override-reason">Reason</label>
          <textarea
            id="override-reason"
            required
            rows={2}
            value={overrideReason}
            onChange={(event) => setOverrideReason(event.target.value)}
          />
        </div>
        <p className="platform__muted">
          Uses the Option A amounts entered above for the selected plan.
        </p>
        <button className="platform__button" type="submit">
          Create override
        </button>
      </form>

      <h3>Active / recent rules for selected plan</h3>
      {planRules.length === 0 && <p className="platform__empty">No pricing rules yet.</p>}
      {planRules.length > 0 && (
        <div className="platform__table-wrap">
          <table className="platform__table">
            <thead>
              <tr>
                <th>Version</th>
                <th>Threshold</th>
                <th>Monthly</th>
                <th>Quarterly</th>
                <th>Active</th>
              </tr>
            </thead>
            <tbody>
              {planRules.map((rule) => (
                <tr key={rule.id}>
                  <td>{rule.version}</td>
                  <td>{rule.included_member_threshold}</td>
                  <td>
                    {rule.monthly_fixed_price} + {rule.monthly_additional_member_rate}/member
                  </td>
                  <td>
                    {rule.quarterly_fixed_price} + {rule.quarterly_additional_member_rate}/member
                  </td>
                  <td>{rule.is_active ? "Yes" : "No"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
