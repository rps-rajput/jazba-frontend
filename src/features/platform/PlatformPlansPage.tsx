import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";

import { Modal } from "../../components/Modal";
import { Toast, type ToastTone } from "../../components/Toast";
import { ApiClientError } from "../../services/apiClient";
import {
  createGymPricingOverride,
  createPricingRule,
  createSubscriptionPlan,
  fetchPricingRules,
  fetchSubscriptionPlans,
  updatePricingRule,
  updateSubscriptionPlan,
  type PricingRule,
  type SubscriptionPlan,
} from "../../services/platformService";

type ToastState = {
  message: string;
  tone: ToastTone;
};

type CreateModal = "plan" | "rule" | "override" | null;
type DeleteTarget =
  | { kind: "plan"; item: SubscriptionPlan }
  | { kind: "rule"; item: PricingRule }
  | null;

function IconEdit() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 20h9"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconDelete() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M3 6h18"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M8 6V4h8v2M19 6l-1 14H6L5 6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M10 11v6M14 11v6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function IconButton({
  label,
  danger,
  onClick,
  children,
}: {
  label: string;
  danger?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={`platform__icon-btn${danger ? " platform__icon-btn--danger" : ""}`}
      aria-label={label}
      title={label}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

export function PlatformPlansPage() {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [rules, setRules] = useState<PricingRule[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [createModal, setCreateModal] = useState<CreateModal>(null);
  const [editingPlan, setEditingPlan] = useState<SubscriptionPlan | null>(null);
  const [editingRule, setEditingRule] = useState<PricingRule | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null);
  const [saving, setSaving] = useState(false);

  const [planName, setPlanName] = useState("");
  const [onboardingFee, setOnboardingFee] = useState("");
  const [threshold, setThreshold] = useState("100");
  const [monthlyFixed, setMonthlyFixed] = useState("");
  const [quarterlyFixed, setQuarterlyFixed] = useState("");
  const [monthlyRate, setMonthlyRate] = useState("");
  const [quarterlyRate, setQuarterlyRate] = useState("");
  const [overrideGymId, setOverrideGymId] = useState("");
  const [overrideReason, setOverrideReason] = useState("");

  const dismissToast = useCallback(() => setToast(null), []);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [planRes, ruleRes] = await Promise.all([
        fetchSubscriptionPlans(),
        fetchPricingRules(),
      ]);
      setPlans(planRes.data.items);
      setRules(ruleRes.data.items);
      setSelectedPlanId((current) => current || planRes.data.items[0]?.id || "");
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
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  function closeCreateModal() {
    setCreateModal(null);
    setSaving(false);
  }

  function openEditPlan(plan: SubscriptionPlan) {
    setEditingPlan(plan);
    setPlanName(plan.name);
    setOnboardingFee(plan.onboarding_fee ?? "");
  }

  function openEditRule(rule: PricingRule) {
    setEditingRule(rule);
    setThreshold(String(rule.included_member_threshold));
    setMonthlyFixed(rule.monthly_fixed_price);
    setQuarterlyFixed(rule.quarterly_fixed_price);
    setMonthlyRate(rule.monthly_additional_member_rate);
    setQuarterlyRate(rule.quarterly_additional_member_rate);
  }

  async function onCreatePlan(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const created = await createSubscriptionPlan({
        name: planName.trim(),
        onboarding_fee: onboardingFee.trim() || null,
      });
      setToast({ tone: "success", message: `Plan “${created.data.name}” created.` });
      setPlanName("");
      setOnboardingFee("");
      setSelectedPlanId(created.data.id);
      closeCreateModal();
      await reload();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unable to create plan.");
    } finally {
      setSaving(false);
    }
  }

  async function onSavePlan(event: FormEvent) {
    event.preventDefault();
    if (!editingPlan) return;
    setError(null);
    setSaving(true);
    try {
      const updated = await updateSubscriptionPlan(editingPlan.id, {
        name: planName.trim(),
        onboarding_fee: onboardingFee.trim() || null,
      });
      setToast({ tone: "success", message: `Plan “${updated.data.name}” updated.` });
      setEditingPlan(null);
      await reload();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unable to update plan.");
    } finally {
      setSaving(false);
    }
  }

  async function onCreateRule(event: FormEvent) {
    event.preventDefault();
    if (!selectedPlanId) {
      setError("Select a plan first.");
      return;
    }
    setError(null);
    setSaving(true);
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
      setToast({
        tone: "success",
        message: "Pricing rule created (Option A). Quarterly price is independent of monthly.",
      });
      closeCreateModal();
      await reload();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unable to create pricing rule.");
    } finally {
      setSaving(false);
    }
  }

  async function onSaveRule(event: FormEvent) {
    event.preventDefault();
    if (!editingRule) return;
    setError(null);
    setSaving(true);
    try {
      await updatePricingRule(editingRule.id, {
        included_member_threshold: Number(threshold),
        monthly_fixed_price: monthlyFixed,
        quarterly_fixed_price: quarterlyFixed,
        monthly_additional_member_rate: monthlyRate,
        quarterly_additional_member_rate: quarterlyRate,
      });
      setToast({ tone: "success", message: "Pricing rule updated." });
      setEditingRule(null);
      await reload();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unable to update pricing rule.");
    } finally {
      setSaving(false);
    }
  }

  async function onCreateOverride(event: FormEvent) {
    event.preventDefault();
    if (!selectedPlanId) {
      setError("Select a plan first.");
      return;
    }
    if (!overrideReason.trim()) {
      setError("A short note is required for gym overrides.");
      return;
    }
    setError(null);
    setSaving(true);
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
      setToast({
        tone: "success",
        message: "Gym pricing override created. It takes precedence over the plan default.",
      });
      setOverrideReason("");
      closeCreateModal();
      await reload();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unable to create override.");
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setSaving(true);
    setError(null);
    try {
      if (deleteTarget.kind === "plan") {
        const updated = await updateSubscriptionPlan(deleteTarget.item.id, { is_active: false });
        setToast({
          tone: "danger",
          message: `Plan “${updated.data.name}” deactivated.`,
        });
        if (selectedPlanId === deleteTarget.item.id) {
          setSelectedPlanId("");
        }
      } else {
        await updatePricingRule(deleteTarget.item.id, { is_active: false });
        setToast({
          tone: "danger",
          message: `Pricing rule v${deleteTarget.item.version} deactivated.`,
        });
      }
      setDeleteTarget(null);
      await reload();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unable to delete item.");
    } finally {
      setSaving(false);
    }
  }

  const planRules = rules.filter((rule) => rule.subscription_plan_id === selectedPlanId);
  const selectedPlan = plans.find((plan) => plan.id === selectedPlanId) ?? null;

  return (
    <div>
      {toast && (
        <Toast message={toast.message} tone={toast.tone} onDismiss={dismissToast} />
      )}

      <div className="platform__toolbar">
        <div>
          <h2 className="platform__page-title">Plans & pricing</h2>
          <p className="platform__muted">
            Configure SaaS plans and Option A pricing (fixed base + overage above an inclusive
            threshold). Monthly and quarterly prices are independent. No annual billing in V1.
          </p>
        </div>
        <div className="platform__actions">
          <button className="button" type="button" onClick={() => setCreateModal("plan")}>
            Create plan
          </button>
          <button
            className="button button--secondary"
            type="button"
            disabled={!selectedPlanId}
            onClick={() => setCreateModal("rule")}
          >
            Add pricing rule
          </button>
          <button
            className="button button--secondary"
            type="button"
            disabled={!selectedPlanId}
            onClick={() => setCreateModal("override")}
          >
            Gym override
          </button>
        </div>
      </div>

      {loading && <p className="platform__muted">Loading…</p>}
      {error && <p className="platform__error">{error}</p>}

      {!loading && (
        <>
          <section className="platform__form-section">
            <h3 className="platform__form-section-title">Plans</h3>
            {plans.length === 0 ? (
              <p className="platform__empty">No plans yet. Create a plan to get started.</p>
            ) : (
              <div className="platform__table-wrap">
                <table className="platform__table">
                  <thead>
                    <tr>
                      <th>Plan</th>
                      <th>Onboarding fee</th>
                      <th>Status</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {plans.map((plan) => (
                      <tr key={plan.id}>
                        <td>{plan.name}</td>
                        <td>{plan.onboarding_fee ?? "—"}</td>
                        <td>
                          <span
                            className={
                              plan.is_active
                                ? "platform__status platform__status--active"
                                : "platform__status"
                            }
                          >
                            {plan.is_active ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td className="platform__table-actions">
                          <div className="platform__actions platform__actions--inline platform__actions--row-end">
                            <button
                              className={
                                selectedPlanId === plan.id
                                  ? "button button--sm platform__select-btn"
                                  : "button button--ghost button--sm platform__select-btn"
                              }
                              type="button"
                              onClick={() => setSelectedPlanId(plan.id)}
                            >
                              {selectedPlanId === plan.id ? "Selected" : "Select"}
                            </button>
                            <div className="platform__icon-actions">
                              <IconButton label={`Edit ${plan.name}`} onClick={() => openEditPlan(plan)}>
                                <IconEdit />
                              </IconButton>
                              {plan.is_active ? (
                                <IconButton
                                  label={`Delete ${plan.name}`}
                                  danger
                                  onClick={() => setDeleteTarget({ kind: "plan", item: plan })}
                                >
                                  <IconDelete />
                                </IconButton>
                              ) : (
                                <span className="platform__icon-slot" aria-hidden="true" />
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <div className="platform__field platform__select-field">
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

          <section className="platform__form-section">
            <h3 className="platform__form-section-title">
              Pricing rules
              {selectedPlan ? ` · ${selectedPlan.name}` : ""}
            </h3>
            {!selectedPlanId && (
              <p className="platform__empty">Select a plan to view its pricing rules.</p>
            )}
            {selectedPlanId && planRules.length === 0 && (
              <p className="platform__empty">No pricing rules yet.</p>
            )}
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
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {planRules.map((rule) => (
                      <tr key={rule.id}>
                        <td>{rule.version}</td>
                        <td>{rule.included_member_threshold}</td>
                        <td>
                          {rule.monthly_fixed_price} + {rule.monthly_additional_member_rate}
                          /member
                        </td>
                        <td>
                          {rule.quarterly_fixed_price} + {rule.quarterly_additional_member_rate}
                          /member
                        </td>
                        <td>
                          <span
                            className={
                              rule.is_active
                                ? "platform__status platform__status--active"
                                : "platform__status"
                            }
                          >
                            {rule.is_active ? "Yes" : "No"}
                          </span>
                        </td>
                        <td className="platform__table-actions">
                          <div className="platform__icon-actions platform__icon-actions--end">
                            <IconButton
                              label={`Edit pricing rule v${rule.version}`}
                              onClick={() => openEditRule(rule)}
                            >
                              <IconEdit />
                            </IconButton>
                            {rule.is_active ? (
                              <IconButton
                                label={`Delete pricing rule v${rule.version}`}
                                danger
                                onClick={() => setDeleteTarget({ kind: "rule", item: rule })}
                              >
                                <IconDelete />
                              </IconButton>
                            ) : (
                              <span className="platform__icon-slot" aria-hidden="true" />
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
        </>
      )}

      {createModal === "plan" && (
        <Modal title="Create plan" size="md" onClose={closeCreateModal}>
          <form
            className="platform__panel platform__panel--flush"
            onSubmit={(event) => void onCreatePlan(event)}
          >
            <div className="platform__form-grid">
              <div className="platform__field platform__field--full">
                <label htmlFor="plan-name">
                  Plan name <span className="platform__required" aria-hidden="true">*</span>
                </label>
                <input
                  id="plan-name"
                  required
                  value={planName}
                  onChange={(event) => setPlanName(event.target.value)}
                />
              </div>
              <div className="platform__field platform__field--full">
                <label htmlFor="plan-onboarding">Onboarding fee (optional)</label>
                <input
                  id="plan-onboarding"
                  value={onboardingFee}
                  placeholder="2000.00"
                  onChange={(event) => setOnboardingFee(event.target.value)}
                />
              </div>
            </div>
            <div className="platform__actions platform__actions--end">
              <button
                className="button button--secondary"
                type="button"
                disabled={saving}
                onClick={closeCreateModal}
              >
                Cancel
              </button>
              <button className="button" type="submit" disabled={saving}>
                {saving ? "Creating…" : "Create plan"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {editingPlan && (
        <Modal title="Edit plan" size="md" onClose={() => setEditingPlan(null)}>
          <form
            className="platform__panel platform__panel--flush"
            onSubmit={(event) => void onSavePlan(event)}
          >
            <div className="platform__form-grid">
              <div className="platform__field platform__field--full">
                <label htmlFor="edit-plan-name">
                  Plan name <span className="platform__required" aria-hidden="true">*</span>
                </label>
                <input
                  id="edit-plan-name"
                  required
                  value={planName}
                  onChange={(event) => setPlanName(event.target.value)}
                />
              </div>
              <div className="platform__field platform__field--full">
                <label htmlFor="edit-plan-onboarding">Onboarding fee (optional)</label>
                <input
                  id="edit-plan-onboarding"
                  value={onboardingFee}
                  placeholder="2000.00"
                  onChange={(event) => setOnboardingFee(event.target.value)}
                />
              </div>
            </div>
            <div className="platform__actions platform__actions--end">
              <button
                className="button button--secondary"
                type="button"
                disabled={saving}
                onClick={() => setEditingPlan(null)}
              >
                Cancel
              </button>
              <button className="button" type="submit" disabled={saving}>
                {saving ? "Saving…" : "Save changes"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {createModal === "rule" && (
        <Modal title="Add Option A pricing rule" size="lg" onClose={closeCreateModal}>
          <form
            className="platform__panel platform__panel--flush"
            onSubmit={(event) => void onCreateRule(event)}
          >
            <p className="platform__muted">
              Creates a pricing rule for{" "}
              <strong>{selectedPlan?.name ?? "the selected plan"}</strong>. Monthly and quarterly
              amounts are independent.
            </p>
            <PricingFields
              threshold={threshold}
              setThreshold={setThreshold}
              monthlyFixed={monthlyFixed}
              setMonthlyFixed={setMonthlyFixed}
              quarterlyFixed={quarterlyFixed}
              setQuarterlyFixed={setQuarterlyFixed}
              monthlyRate={monthlyRate}
              setMonthlyRate={setMonthlyRate}
              quarterlyRate={quarterlyRate}
              setQuarterlyRate={setQuarterlyRate}
              idPrefix="create"
            />
            <div className="platform__actions platform__actions--end">
              <button
                className="button button--secondary"
                type="button"
                disabled={saving}
                onClick={closeCreateModal}
              >
                Cancel
              </button>
              <button className="button" type="submit" disabled={saving}>
                {saving ? "Creating…" : "Create pricing rule"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {editingRule && (
        <Modal
          title={`Edit pricing rule v${editingRule.version}`}
          size="lg"
          onClose={() => setEditingRule(null)}
        >
          <form
            className="platform__panel platform__panel--flush"
            onSubmit={(event) => void onSaveRule(event)}
          >
            <PricingFields
              threshold={threshold}
              setThreshold={setThreshold}
              monthlyFixed={monthlyFixed}
              setMonthlyFixed={setMonthlyFixed}
              quarterlyFixed={quarterlyFixed}
              setQuarterlyFixed={setQuarterlyFixed}
              monthlyRate={monthlyRate}
              setMonthlyRate={setMonthlyRate}
              quarterlyRate={quarterlyRate}
              setQuarterlyRate={setQuarterlyRate}
              idPrefix="edit"
            />
            <div className="platform__actions platform__actions--end">
              <button
                className="button button--secondary"
                type="button"
                disabled={saving}
                onClick={() => setEditingRule(null)}
              >
                Cancel
              </button>
              <button className="button" type="submit" disabled={saving}>
                {saving ? "Saving…" : "Save changes"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {createModal === "override" && (
        <Modal title="Gym pricing override" size="lg" onClose={closeCreateModal}>
          <form
            className="platform__panel platform__panel--flush"
            onSubmit={(event) => void onCreateOverride(event)}
          >
            <p className="platform__muted">
              Override Option A amounts for one gym on{" "}
              <strong>{selectedPlan?.name ?? "the selected plan"}</strong>. This takes precedence
              over the plan default.
            </p>
            <div className="platform__form-grid">
              <div className="platform__field platform__field--full">
                <label htmlFor="override-gym">
                  Gym ID <span className="platform__required" aria-hidden="true">*</span>
                </label>
                <input
                  id="override-gym"
                  required
                  value={overrideGymId}
                  onChange={(event) => setOverrideGymId(event.target.value)}
                />
              </div>
            </div>
            <PricingFields
              threshold={threshold}
              setThreshold={setThreshold}
              monthlyFixed={monthlyFixed}
              setMonthlyFixed={setMonthlyFixed}
              quarterlyFixed={quarterlyFixed}
              setQuarterlyFixed={setQuarterlyFixed}
              monthlyRate={monthlyRate}
              setMonthlyRate={setMonthlyRate}
              quarterlyRate={quarterlyRate}
              setQuarterlyRate={setQuarterlyRate}
              idPrefix="override"
            />
            <div className="platform__field platform__field--spaced">
              <label htmlFor="override-reason">
                Note <span className="platform__required" aria-hidden="true">*</span>
              </label>
              <textarea
                id="override-reason"
                required
                rows={2}
                placeholder="Short note for the override audit log"
                value={overrideReason}
                onChange={(event) => setOverrideReason(event.target.value)}
              />
            </div>
            <div className="platform__actions platform__actions--end">
              <button
                className="button button--secondary"
                type="button"
                disabled={saving}
                onClick={closeCreateModal}
              >
                Cancel
              </button>
              <button className="button" type="submit" disabled={saving}>
                {saving ? "Creating…" : "Create override"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {deleteTarget && (
        <Modal
          title={
            deleteTarget.kind === "plan"
              ? `Deactivate ${deleteTarget.item.name}?`
              : `Deactivate pricing rule v${deleteTarget.item.version}?`
          }
          size="sm"
          onClose={() => setDeleteTarget(null)}
        >
          <div className="platform__panel platform__panel--flush">
            <p className="platform__muted">
              This deactivates the {deleteTarget.kind === "plan" ? "plan" : "pricing rule"}. It does
              not hard-delete history used by billing.
            </p>
            <div className="platform__actions platform__actions--end">
              <button
                className="button button--secondary"
                type="button"
                disabled={saving}
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
              <button
                className="button button--danger"
                type="button"
                disabled={saving}
                onClick={() => void confirmDelete()}
              >
                {saving ? "Deactivating…" : "Deactivate"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function PricingFields({
  threshold,
  setThreshold,
  monthlyFixed,
  setMonthlyFixed,
  quarterlyFixed,
  setQuarterlyFixed,
  monthlyRate,
  setMonthlyRate,
  quarterlyRate,
  setQuarterlyRate,
  idPrefix,
}: {
  threshold: string;
  setThreshold: (value: string) => void;
  monthlyFixed: string;
  setMonthlyFixed: (value: string) => void;
  quarterlyFixed: string;
  setQuarterlyFixed: (value: string) => void;
  monthlyRate: string;
  setMonthlyRate: (value: string) => void;
  quarterlyRate: string;
  setQuarterlyRate: (value: string) => void;
  idPrefix: string;
}) {
  return (
    <div className="platform__form-grid">
      <div className="platform__field">
        <label htmlFor={`${idPrefix}-threshold`}>
          Inclusive member threshold{" "}
          <span className="platform__required" aria-hidden="true">
            *
          </span>
        </label>
        <input
          id={`${idPrefix}-threshold`}
          required
          value={threshold}
          onChange={(event) => setThreshold(event.target.value)}
        />
      </div>
      <div className="platform__field">
        <label htmlFor={`${idPrefix}-monthly-fixed`}>
          Monthly fixed price{" "}
          <span className="platform__required" aria-hidden="true">
            *
          </span>
        </label>
        <input
          id={`${idPrefix}-monthly-fixed`}
          required
          value={monthlyFixed}
          onChange={(event) => setMonthlyFixed(event.target.value)}
        />
      </div>
      <div className="platform__field">
        <label htmlFor={`${idPrefix}-quarterly-fixed`}>
          Quarterly fixed price{" "}
          <span className="platform__required" aria-hidden="true">
            *
          </span>
        </label>
        <input
          id={`${idPrefix}-quarterly-fixed`}
          required
          value={quarterlyFixed}
          onChange={(event) => setQuarterlyFixed(event.target.value)}
        />
      </div>
      <div className="platform__field">
        <label htmlFor={`${idPrefix}-monthly-rate`}>
          Monthly additional-member rate{" "}
          <span className="platform__required" aria-hidden="true">
            *
          </span>
        </label>
        <input
          id={`${idPrefix}-monthly-rate`}
          required
          value={monthlyRate}
          onChange={(event) => setMonthlyRate(event.target.value)}
        />
      </div>
      <div className="platform__field">
        <label htmlFor={`${idPrefix}-quarterly-rate`}>
          Quarterly additional-member rate{" "}
          <span className="platform__required" aria-hidden="true">
            *
          </span>
        </label>
        <input
          id={`${idPrefix}-quarterly-rate`}
          required
          value={quarterlyRate}
          onChange={(event) => setQuarterlyRate(event.target.value)}
        />
      </div>
    </div>
  );
}
