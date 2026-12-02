import { useEffect, useState, type FormEvent } from "react";
import { Link, useOutletContext, useParams } from "react-router-dom";

import { ApiClientError } from "../../services/apiClient";
import {
  fetchPlatformGymDetail,
  startSupportAccess,
  type PlatformGym,
} from "../../services/platformService";
import type { PlatformOutletContext } from "./PlatformLayout";
import {
  grantForGym,
  operationalStatusLabel,
  ownerContact,
  reasonIsValid,
} from "./platformDisplay";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function statusClass(status: string): string {
  if (status === "suspended") return "platform__status platform__status--suspended";
  if (status === "active") return "platform__status platform__status--active";
  return "platform__status";
}

function formatAddress(gym: PlatformGym): string {
  const parts = [gym.address_line, gym.city, gym.state, gym.pin_code].filter(
    (part) => part && String(part).trim(),
  );
  return parts.length > 0 ? parts.join(", ") : "—";
}

function financialYearLabel(month: number | null | undefined): string {
  if (!month || month < 1 || month > 12) return "—";
  return MONTHS[month - 1] ?? "—";
}

export function PlatformGymDetailPage() {
  const { gymId = "" } = useParams();
  const { grants, refreshGrants } = useOutletContext<PlatformOutletContext>();
  const existingGrant = grantForGym(grants, gymId);
  const [gym, setGym] = useState<PlatformGym | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    if (!gymId) return;
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    fetchPlatformGymDetail(gymId, controller.signal)
      .then((response) => setGym(response.data))
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setGym(null);
        setError(
          err instanceof ApiClientError
            ? err.message
            : err instanceof Error
              ? err.message
              : "Unable to load gym detail.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [gymId, existingGrant?.id]);

  async function onStart(event: FormEvent) {
    event.preventDefault();
    if (!reasonIsValid(reason)) {
      setError("A non-empty reason is required to start support access.");
      return;
    }
    setStarting(true);
    setError(null);
    try {
      await startSupportAccess({ gymId, reason: reason.trim() });
      await refreshGrants();
      setReason("");
    } catch (err: unknown) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to start support access.",
      );
    } finally {
      setStarting(false);
    }
  }

  if (!gymId) {
    return <p className="platform__empty">Gym not specified.</p>;
  }

  const supportActive = Boolean(existingGrant) || Boolean(gym?.support_access?.active);

  return (
    <div>
      <Link className="platform__back" to="/platform/gyms">
        <span className="platform__back-arrow" aria-hidden="true">
          ←
        </span>
        Back to gyms
      </Link>
      <h2 className="platform__page-title">{gym?.name ?? "Gym detail"}</h2>
      <p className="platform__muted">
        Platform gym profile. This does not switch you into the gym tenant.
      </p>

      {loading && <p className="platform__muted">Loading gym…</p>}
      {error && <p className="platform__error">{error}</p>}

      {gym && (
        <>
          {supportActive && (
            <p className="platform__banner" role="status">
              Read-only support access is active. Member names and phone numbers are not shown.
            </p>
          )}

          <dl className="platform__detail-grid">
            <div>
              <dt>Operational status</dt>
              <dd>
                <span className={statusClass(gym.status)}>
                  {operationalStatusLabel(gym.status)}
                </span>
              </dd>
            </div>
            <div>
              <dt>Live active members</dt>
              <dd>{gym.live_active_members}</dd>
            </div>
            <div>
              <dt>As of</dt>
              <dd>{gym.as_of_date}</dd>
            </div>
            <div>
              <dt>Owner / contact</dt>
              <dd>{ownerContact(gym.owner)}</dd>
            </div>
            <div>
              <dt>Gym phone</dt>
              <dd>{gym.phone ?? "—"}</dd>
            </div>
            <div>
              <dt>Gym email</dt>
              <dd>{gym.email ?? "—"}</dd>
            </div>
            <div>
              <dt>Address</dt>
              <dd>{formatAddress(gym)}</dd>
            </div>
            <div>
              <dt>Timezone</dt>
              <dd>{gym.timezone}</dd>
            </div>
            <div>
              <dt>Currency</dt>
              <dd>{gym.currency_code}</dd>
            </div>
            <div>
              <dt>Financial year start</dt>
              <dd>{financialYearLabel(gym.financial_year_start_month)}</dd>
            </div>
            <div>
              <dt>Opening date</dt>
              <dd>{gym.opening_date ?? "—"}</dd>
            </div>
            <div>
              <dt>Created</dt>
              <dd>{gym.created_at ? gym.created_at.slice(0, 10) : "—"}</dd>
            </div>
          </dl>

          {gym.modules.length > 0 && (
            <section className="platform__form-section">
              <h3 className="platform__form-section-title">Modules</h3>
              <ul className="platform__module-list">
                {gym.modules.map((module) => (
                  <li key={module.key}>
                    <div>
                      <strong>{module.label}</strong>
                      <span className="platform__module-meta">{module.key}</span>
                    </div>
                    <span
                      className={
                        module.enabled
                          ? "platform__status platform__status--active"
                          : "platform__status"
                      }
                    >
                      {module.enabled ? "Enabled" : "Disabled"}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <p className="platform__note">
            <Link className="platform__link" to={`/platform/billing/${gym.id}`}>
              Subscription billing
            </Link>
            {" · "}
            <Link className="platform__link" to="/platform/modules">
              Manage modules
            </Link>
            {" · "}
            <Link className="platform__link" to="/platform/support">
              Support sessions
            </Link>
          </p>

          {!supportActive && (
            <form className="platform__dialog" onSubmit={(event) => void onStart(event)}>
              <h3 className="platform__form-section-title">Start support access</h3>
              <p className="platform__muted">
                Optional. Starts a read-only support session for this gym. It does not create a gym
                membership or impersonate the owner.
              </p>
              <div className="platform__field">
                <label htmlFor="detail-support-reason">
                  Support reason <span className="platform__required" aria-hidden="true">*</span>
                </label>
                <textarea
                  id="detail-support-reason"
                  value={reason}
                  required
                  rows={3}
                  onChange={(event) => setReason(event.target.value)}
                />
              </div>
              <div className="platform__actions platform__actions--end">
                <button className="button" type="submit" disabled={starting}>
                  Start read-only support access
                </button>
              </div>
            </form>
          )}
        </>
      )}
    </div>
  );
}
