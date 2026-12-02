import { useCallback, useState, type FormEvent } from "react";
import { Link, useOutletContext } from "react-router-dom";

import { Toast, type ToastTone } from "../../components/Toast";
import { ApiClientError } from "../../services/apiClient";
import { endSupportAccess, startSupportAccess } from "../../services/platformService";
import type { PlatformOutletContext } from "./PlatformLayout";
import { reasonIsValid } from "./platformDisplay";

type ToastState = {
  message: string;
  tone: ToastTone;
};

function grantStatusClass(status: string): string {
  if (status === "active") return "platform__status platform__status--active";
  if (status === "ended") return "platform__status";
  return "platform__status platform__status--warning";
}

export function PlatformSupportPage() {
  const { grants, refreshGrants } = useOutletContext<PlatformOutletContext>();
  const [gymId, setGymId] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const dismissToast = useCallback(() => setToast(null), []);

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
    try {
      await startSupportAccess({ gymId: gymId.trim(), reason: reason.trim() });
      await refreshGrants();
      setToast({
        tone: "success",
        message: "Read-only support session started. You are not signed in as the gym owner.",
      });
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
    try {
      await endSupportAccess(grantId);
      await refreshGrants();
      setToast({ tone: "success", message: "Support session ended." });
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
      {toast && (
        <Toast message={toast.message} tone={toast.tone} onDismiss={dismissToast} />
      )}
      <div className="platform__toolbar">
        <div>
          <h2 className="platform__page-title">Support sessions</h2>
          <p className="platform__muted">
            Support access is read-only, audited, and does not create a gym_users membership or
            switch your session into a gym-owner account.
          </p>
        </div>
      </div>

      {error && <p className="platform__error">{error}</p>}

      <form className="platform__dialog" onSubmit={(event) => void onStart(event)}>
        <h3 className="platform__form-section-title">Start support access</h3>
        <div className="platform__form-grid">
          <div className="platform__field">
            <label htmlFor="support-gym-id">
              Gym ID <span className="platform__required" aria-hidden="true">*</span>
            </label>
            <input
              id="support-gym-id"
              value={gymId}
              onChange={(event) => setGymId(event.target.value)}
              required
            />
          </div>
          <div className="platform__field platform__field--full">
            <label htmlFor="support-reason">
              Reason <span className="platform__required" aria-hidden="true">*</span>
            </label>
            <textarea
              id="support-reason"
              value={reason}
              required
              rows={3}
              onChange={(event) => setReason(event.target.value)}
            />
          </div>
        </div>
        <div className="platform__actions platform__actions--end">
          <button className="button" type="submit" disabled={saving}>
            Start read-only session
          </button>
        </div>
      </form>

      <section className="platform__form-section">
        <h3 className="platform__form-section-title">Active sessions</h3>
        {active.length === 0 && <p className="platform__empty">No active support sessions.</p>}
        {active.length > 0 && (
          <ul className="platform__session-list">
            {active.map((grant) => (
              <li key={grant.id}>
                <div>
                  <strong>
                    <Link className="platform__link" to={`/platform/gyms/${grant.gym_id}`}>
                      Gym {grant.gym_id.slice(0, 8)}…
                    </Link>
                  </strong>
                  <span>{grant.reason}</span>
                  <span className="platform__session-meta">
                    Started {grant.started_at ?? "—"} · ends {grant.ends_at ?? "—"}
                  </span>
                </div>
                <button
                  className="button button--ghost button--sm"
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
      </section>

      <section className="platform__form-section">
        <h3 className="platform__form-section-title">History</h3>
        {history.length === 0 && <p className="platform__empty">No ended sessions yet.</p>}
        {history.length > 0 && (
          <ul className="platform__session-list">
            {history.map((grant) => (
              <li key={grant.id}>
                <div>
                  <span className={grantStatusClass(grant.status)}>{grant.status}</span>
                  <span>{grant.reason}</span>
                  <span className="platform__session-meta">
                    {grant.started_at ?? "—"} → {grant.ended_at ?? grant.ends_at ?? "—"}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
