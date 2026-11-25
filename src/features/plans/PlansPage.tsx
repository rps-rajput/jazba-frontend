import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { useAuth } from "../auth/useAuth";
import { ApiClientError } from "../../services/apiClient";
import { deactivatePlan, listPlans } from "../../services/planService";
import type { MembershipPlan } from "../../types/plans";

import "./PlansPage.scss";

function formatDuration(plan: MembershipPlan): string {
  const unit = plan.duration_unit === "months" ? "month" : "day";
  const plural = plan.duration_value === 1 ? unit : `${unit}s`;
  return `${plan.duration_value} ${plural}`;
}

export function PlansPage() {
  const { profile } = useAuth();
  const gymId = profile?.current_gym?.id;
  const isOwner = profile?.current_gym?.role === "GYM_OWNER";

  const [items, setItems] = useState<MembershipPlan[]>([]);
  const [includeInactive, setIncludeInactive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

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
      <h2>Membership plans</h2>
      <p className="plans__intro">
        Create reusable duration and price catalogs for enrollments. Plan edits do not change past
        membership snapshots.
      </p>

      <div className="plans__toolbar">
        <label className="plans__check">
          <input
            type="checkbox"
            checked={includeInactive}
            onChange={(event) => setIncludeInactive(event.target.checked)}
          />
          Show inactive
        </label>
        {isOwner && (
          <Link className="plans__create" to="/plans/new">
            New plan
          </Link>
        )}
      </div>

      {error && <p className="plans__error">{error}</p>}
      {loading && <p className="plans__muted">Loading plans…</p>}

      {!loading && items.length === 0 && (
        <p className="plans__empty">No plans yet{isOwner ? ". Create your first plan." : "."}</p>
      )}

      {!loading && items.length > 0 && (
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
                  <div>{plan.name}</div>
                  {plan.description && <div className="plans__muted">{plan.description}</div>}
                </td>
                <td>{formatDuration(plan)}</td>
                <td>
                  {plan.currency_code} {plan.price}
                </td>
                <td>{plan.is_active ? "Active" : "Inactive"}</td>
                {isOwner && (
                  <td>
                    <div className="plans__actions">
                      <Link className="plans__link" to={`/plans/${plan.id}`}>
                        Edit
                      </Link>
                      {plan.is_active && (
                        <button
                          type="button"
                          className="plans__button"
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
      )}
    </section>
  );
}
