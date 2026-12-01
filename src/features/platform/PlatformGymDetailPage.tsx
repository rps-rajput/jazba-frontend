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
    setGym(null);
    fetchPlatformGymDetail(gymId, controller.signal)
      .then((response) => setGym(response.data))
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        if (err instanceof ApiClientError && err.code === "SUPPORT_ACCESS_REQUIRED") {
          setError(null);
          setGym(null);
          return;
        }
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

  if (!existingGrant && !gym) {
    return (
      <div>
        <h3>Gym detail</h3>
        {loading && <p className="platform__muted">Checking support access…</p>}
        {error && <p className="platform__error">{error}</p>}
        <p className="platform__muted">
          An active read-only support grant is required. This does not create a gym membership or
          impersonate the gym owner.
        </p>
        <form className="platform__dialog" onSubmit={(event) => void onStart(event)}>
          <div className="platform__field">
            <label htmlFor="detail-support-reason">Support reason</label>
            <textarea
              id="detail-support-reason"
              value={reason}
              required
              rows={3}
              onChange={(event) => setReason(event.target.value)}
            />
          </div>
          <button className="platform__button" type="submit" disabled={starting}>
            Start read-only support access
          </button>
        </form>
        <p className="platform__note">
          <Link className="platform__link" to="/platform/support">
            Open support sessions
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div>
      <h3>{gym?.name ?? "Gym detail"}</h3>
      {loading && <p className="platform__muted">Loading gym…</p>}
      {error && <p className="platform__error">{error}</p>}
      {gym && (
        <>
          <p className="platform__banner" role="status">
            Read-only support access. Member names and phone numbers are not shown.
          </p>
          <dl className="members__grid">
            <div>
              <dt>Operational status</dt>
              <dd>{operationalStatusLabel(gym.status)}</dd>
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
              <dt>Timezone</dt>
              <dd>{gym.timezone}</dd>
            </div>
            <div>
              <dt>Owner / contact</dt>
              <dd>{ownerContact(gym.owner)}</dd>
            </div>
            <div>
              <dt>Gym phone</dt>
              <dd>{gym.phone ?? "—"}</dd>
            </div>
          </dl>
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
        </>
      )}
    </div>
  );
}
