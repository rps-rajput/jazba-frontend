import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { useAuth } from "../auth/useAuth";
import { ApiClientError } from "../../services/apiClient";
import { createPlan, fetchPlan, updatePlan } from "../../services/planService";
import { PLAN_PRESETS, type DurationUnit } from "../../types/plans";

import "./PlansPage.scss";

export function PlanFormPage() {
  const { planId } = useParams<{ planId: string }>();
  const isEdit = Boolean(planId);
  const navigate = useNavigate();
  const { profile } = useAuth();
  const gymId = profile?.current_gym?.id;
  const isOwner = profile?.current_gym?.role === "GYM_OWNER";

  const [name, setName] = useState("");
  const [durationUnit, setDurationUnit] = useState<DurationUnit>("months");
  const [durationValue, setDurationValue] = useState(1);
  const [price, setPrice] = useState("1000.00");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!gymId || !planId) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    fetchPlan(gymId, planId, controller.signal)
      .then((response) => {
        const plan = response.data;
        setName(plan.name);
        setDurationUnit(plan.duration_unit);
        setDurationValue(plan.duration_value);
        setPrice(plan.price);
        setDescription(plan.description ?? "");
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) {
          return;
        }
        const message =
          err instanceof ApiClientError
            ? err.message
            : err instanceof Error
              ? err.message
              : "Unable to load plan.";
        setError(message);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [gymId, planId]);

  function applyPreset(unit: DurationUnit, value: number, label: string) {
    setDurationUnit(unit);
    setDurationValue(value);
    if (!name.trim()) {
      setName(label);
    }
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!gymId || !isOwner) {
      return;
    }
    setSubmitting(true);
    setError(null);

    const payload = {
      name: name.trim(),
      duration_unit: durationUnit,
      duration_value: durationValue,
      price: price.trim(),
      description: description.trim() || null,
    };

    try {
      if (isEdit && planId) {
        await updatePlan(gymId, planId, payload);
      } else {
        await createPlan(gymId, payload);
      }
      navigate("/plans", { replace: true });
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to save plan.";
      setError(message);
    } finally {
      setSubmitting(false);
    }
  }

  if (!gymId) {
    return (
      <section className="plans">
        <h2>{isEdit ? "Edit plan" : "New plan"}</h2>
        <p className="plans__empty">No gym is selected.</p>
      </section>
    );
  }

  if (!isOwner) {
    return (
      <section className="plans">
        <h2>{isEdit ? "Edit plan" : "New plan"}</h2>
        <p className="plans__error">Only gym owners can create or edit plans.</p>
        <Link className="plans__link" to="/plans">
          Back to plans
        </Link>
      </section>
    );
  }

  return (
    <section className="plans">
      <h2>{isEdit ? "Edit plan" : "New plan"}</h2>
      <p className="plans__intro">
        Use a preset for common durations, or enter a custom day/month length. Price is stored in
        INR.
      </p>

      {error && <p className="plans__error">{error}</p>}
      {loading && <p className="plans__muted">Loading…</p>}

      {!loading && (
        <form className="plans__form" onSubmit={onSubmit}>
          <fieldset className="plans__fieldset">
            <legend>Presets</legend>
            <div className="plans__presets">
              {PLAN_PRESETS.map((preset) => {
                const active =
                  durationUnit === preset.duration_unit &&
                  durationValue === preset.duration_value;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    className={`plans__preset${active ? " is-active" : ""}`}
                    onClick={() =>
                      applyPreset(preset.duration_unit, preset.duration_value, preset.label)
                    }
                  >
                    {preset.label}
                  </button>
                );
              })}
              <button
                type="button"
                className={`plans__preset${durationUnit === "days" ? " is-active" : ""}`}
                onClick={() => applyPreset("days", durationUnit === "days" ? durationValue : 30, "Custom")}
              >
                Custom days
              </button>
            </div>
          </fieldset>

          <fieldset className="plans__fieldset">
            <legend>Details</legend>
            <div className="plans__field">
              <label htmlFor="plan-name">Plan name</label>
              <input
                id="plan-name"
                required
                maxLength={120}
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </div>

            <div className="plans__row">
              <div className="plans__field">
                <label htmlFor="plan-unit">Duration unit</label>
                <select
                  id="plan-unit"
                  value={durationUnit}
                  onChange={(event) => setDurationUnit(event.target.value as DurationUnit)}
                >
                  <option value="months">Months</option>
                  <option value="days">Days</option>
                </select>
              </div>
              <div className="plans__field">
                <label htmlFor="plan-value">Duration value</label>
                <input
                  id="plan-value"
                  type="number"
                  required
                  min={1}
                  step={1}
                  value={durationValue}
                  onChange={(event) => setDurationValue(Number(event.target.value))}
                />
              </div>
              <div className="plans__field">
                <label htmlFor="plan-price">Price (INR)</label>
                <input
                  id="plan-price"
                  required
                  inputMode="decimal"
                  pattern="[0-9]+([.][0-9]{1,2})?"
                  title="Enter an amount with up to 2 decimal places, e.g. 1000 or 1000.00"
                  value={price}
                  onChange={(event) => setPrice(event.target.value)}
                />
              </div>
            </div>

            <div className="plans__field">
              <label htmlFor="plan-description">Description (optional)</label>
              <textarea
                id="plan-description"
                maxLength={2000}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </div>
          </fieldset>

          <button className="plans__submit" type="submit" disabled={submitting}>
            {submitting ? "Saving…" : isEdit ? "Save changes" : "Create plan"}
          </button>
          <Link className="plans__link" to="/plans">
            Cancel
          </Link>
        </form>
      )}
    </section>
  );
}
