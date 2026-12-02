import { useEffect, useState } from "react";

import { Modal } from "../../components/Modal";
import { useAuth } from "../auth/useAuth";
import { ApiClientError } from "../../services/apiClient";
import { useIsPhone } from "../../lib/useIsPhone";
import { deactivatePlan, listPlans } from "../../services/planService";
import type { MembershipPlan } from "../../types/plans";
import { PlanForm } from "./PlanForm";

import "./PlansPage.scss";

function formatDuration(plan: MembershipPlan): string {
  const unit = plan.duration_unit === "months" ? "month" : "day";
  const plural = plan.duration_value === 1 ? unit : `${unit}s`;
  return `${plan.duration_value} ${plural}`;
}

export function PlansPage() {
  const { profile } = useAuth();
  const gymId = profile?.current_gym?.id;
  const isPhone = useIsPhone();
  const isOwner = profile?.current_gym?.role === "GYM_OWNER";

  const [items, setItems] = useState<MembershipPlan[]>([]);
  const [includeInactive, setIncludeInactive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState<MembershipPlan | null>(null);

  useEffect(() => {
    if (!gymId) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);

    listPlans(gymId, { includeInactive, page: 1, pageSize: 100 }, controller.signal)
      .then((response) => {
        setItems(response.data.items);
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
              : "Unable to load plans.";
        setError(message);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [gymId, includeInactive]);

  async function onDeactivate(planId: string) {
    if (!gymId || !isOwner) {
      return;
    }
    setBusyId(planId);
    setError(null);
    try {
      await deactivatePlan(gymId, planId);
      setItems((current) =>
        includeInactive
          ? current.map((plan) =>
              plan.id === planId ? { ...plan, is_active: false } : plan,
            )
          : current.filter((plan) => plan.id !== planId),
      );
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to deactivate plan.";
      setError(message);
    } finally {
      setBusyId(null);
    }
  }

  function upsertPlan(plan: MembershipPlan) {
    setItems((current) => {
      const index = current.findIndex((item) => item.id === plan.id);
      if (index === -1) {
        return includeInactive || plan.is_active ? [plan, ...current] : current;
      }
      const next = [...current];
      next[index] = plan;
      return next;
    });
  }

  if (!gymId) {
    return (
      <section className="plans">
        <h2>Membership plans</h2>
        <p className="plans__empty">No gym is selected.</p>
      </section>
    );
  }

  return (
    <section className="plans">
      <header className="plans__hero">
        <div>
          <h2>Membership plans</h2>
          <p className="plans__intro">
            Create reusable duration and price catalogs for enrollments. Plan edits do not change
            past membership snapshots.
          </p>
        </div>
        {isOwner && (
          <button
            type="button"
            className="button button--block-sm"
            onClick={() => setShowCreate(true)}
          >
            New plan
          </button>
        )}
      </header>

      <div className="plans__toolbar">
        <label className="plans__check">
          <input
            type="checkbox"
            checked={includeInactive}
            onChange={(event) => setIncludeInactive(event.target.checked)}
          />
          Show inactive
        </label>
      </div>

      {error && <p className="plans__error">{error}</p>}
      {loading && <p className="plans__muted">Loading plans…</p>}

      {!loading && items.length === 0 && (
        <p className="plans__empty">No plans yet{isOwner ? ". Create your first plan." : "."}</p>
      )}

      {!loading && items.length > 0 && (
        <>
        {isPhone && (
        <ul className="jazba-cards plans__cards">
          {items.map((plan) => (
            <li key={plan.id} className="jazba-card">
              <div className="jazba-card__title">
                <strong>{plan.name}</strong>
                <span
                  className={
                    plan.is_active
                      ? "plans__status plans__status--active"
                      : "plans__status plans__status--inactive"
                  }
                >
                  {plan.is_active ? "Active" : "Inactive"}
                </span>
              </div>
              {plan.description && <div className="jazba-card__meta">{plan.description}</div>}
              <dl>
                <div className="jazba-card__row">
                  <dt>Duration</dt>
                  <dd>{formatDuration(plan)}</dd>
                </div>
                <div className="jazba-card__row">
                  <dt>Price</dt>
                  <dd>
                    {plan.currency_code} {plan.price}
                  </dd>
                </div>
              </dl>
              {isOwner && (
                <div className="jazba-card__actions">
                  <button
                    type="button"
                    className="button button--ghost button--sm"
                    onClick={() => setEditing(plan)}
                  >
                    Edit
                  </button>
                  {plan.is_active && (
                    <button
                      type="button"
                      className="plans__deactivate"
                      disabled={busyId === plan.id}
                      onClick={() => onDeactivate(plan.id)}
                    >
                      Deactivate
                    </button>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
        )}
        {!isPhone && (
        <div className="plans__table-wrap jazba-desktop-table">
          <table className="plans__table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Duration</th>
                <th>Price</th>
                <th>Status</th>
                {isOwner && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {items.map((plan) => (
                <tr key={plan.id}>
                  <td>
                    <div className="plans__name">{plan.name}</div>
                    {plan.description && (
                      <div className="plans__description">{plan.description}</div>
                    )}
                  </td>
                  <td>{formatDuration(plan)}</td>
                  <td className="plans__price">
                    {plan.currency_code} {plan.price}
                  </td>
                  <td>
                    <span
                      className={
                        plan.is_active
                          ? "plans__status plans__status--active"
                          : "plans__status plans__status--inactive"
                      }
                    >
                      {plan.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  {isOwner && (
                    <td>
                      <div className="plans__row-actions">
                        <button
                          type="button"
                          className="button button--ghost button--sm"
                          onClick={() => setEditing(plan)}
                        >
                          Edit
                        </button>
                        {plan.is_active && (
                          <button
                            type="button"
                            className="plans__deactivate"
                            disabled={busyId === plan.id}
                            onClick={() => onDeactivate(plan.id)}
                          >
                            Deactivate
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        )}
        </>
      )}

      {showCreate && isOwner && (
        <Modal title="New plan" size="lg" onClose={() => setShowCreate(false)}>
          <PlanForm
            gymId={gymId}
            onCancel={() => setShowCreate(false)}
            onSaved={(plan) => {
              upsertPlan(plan);
              setShowCreate(false);
            }}
          />
        </Modal>
      )}

      {editing && isOwner && (
        <Modal title={`Edit ${editing.name}`} size="lg" onClose={() => setEditing(null)}>
          <PlanForm
            gymId={gymId}
            planId={editing.id}
            onCancel={() => setEditing(null)}
            onSaved={(plan) => {
              upsertPlan(plan);
              setEditing(null);
            }}
          />
        </Modal>
      )}
    </section>
  );
}
