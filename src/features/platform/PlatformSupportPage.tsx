import { useState, type FormEvent } from "react";
import { Link, useOutletContext } from "react-router-dom";

import { ApiClientError } from "../../services/apiClient";
import { endSupportAccess, startSupportAccess } from "../../services/platformService";
import type { PlatformOutletContext } from "./PlatformLayout";
import { reasonIsValid } from "./platformDisplay";

export function PlatformSupportPage() {
  const { grants, refreshGrants } = useOutletContext<PlatformOutletContext>();
  const [gymId, setGymId] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onStart(event: FormEvent) {
    event.preventDefault();
    if (!gymId.trim()) {
      setError("Gym ID is required.");
      return;
    }
    if (!reasonIsValid(reason)) {
      setError("A non-empty reason is required to start support access.");
      return;
    }
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      await startSupportAccess({ gymId: gymId.trim(), reason: reason.trim() });
      await refreshGrants();
      setMessage("Read-only support session started. You are not signed in as the gym owner.");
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
      setSaving(false);
    }
  }

  async function onEnd(grantId: string) {
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      await endSupportAccess(grantId);
      await refreshGrants();
      setMessage("Support session ended.");
    } catch (err: unknown) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to end support access.",
      );
    } finally {
      setSaving(false);
    }
  }

  const active = grants.filter((grant) => grant.status === "active");
  const history = grants.filter((grant) => grant.status !== "active");

  return (
    <div>
      <h3>Support sessions</h3>
      <p className="platform__muted">
        Support access is read-only, audited, and does not create a gym_users membership or switch
        your session into a gym-owner account.
      </p>

      {error && <p className="platform__error">{error}</p>}
      {message && <p className="platform__ok">{message}</p>}

      <form className="platform__dialog" onSubmit={(event) => void onStart(event)}>
        <h3>Start support access</h3>
        <div className="platform__field">
          <label htmlFor="support-gym-id">Gym ID</label>
          <input
            id="support-gym-id"
            value={gymId}
            onChange={(event) => setGymId(event.target.value)}
            required
          />
        </div>
        <div className="platform__field">
          <label htmlFor="support-reason">Reason</label>
          <textarea
            id="support-reason"
            value={reason}
            required
            rows={3}
            onChange={(event) => setReason(event.target.value)}
          />
        </div>
        <button className="platform__button" type="submit" disabled={saving}>
          Start read-only session
        </button>
      </form>

      <h3>Active sessions</h3>
      {active.length === 0 && <p className="platform__empty">No active support sessions.</p>}
      {active.length > 0 && (
        <ul className="settings-page__list">
          {active.map((grant) => (
            <li key={grant.id}>
              <div>
                <strong>
                  <Link className="platform__link" to={`/platform/gyms/${grant.gym_id}`}>
                    Gym {grant.gym_id.slice(0, 8)}…
                  </Link>
                </strong>
                <span>{grant.reason}</span>
                <span className="platform__muted">
                  Started {grant.started_at ?? "—"} · ends {grant.ends_at ?? "—"}
                </span>
              </div>
              <button
                className="platform__button platform__button--ghost"
                type="button"
                disabled={saving}
                onClick={() => void onEnd(grant.id)}
              >
                End session
              </button>
            </li>
          ))}
        </ul>
      )}

      <h3>History</h3>
      {history.length === 0 && <p className="platform__empty">No ended sessions yet.</p>}
      {history.length > 0 && (
        <ul className="settings-page__list">
          {history.map((grant) => (
            <li key={grant.id}>
              <div>
                <strong>{grant.status}</strong>
                <span>{grant.reason}</span>
                <span className="platform__muted">
                  {grant.started_at ?? "—"} → {grant.ended_at ?? grant.ends_at ?? "—"}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
