import { useEffect, useState, type FormEvent } from "react";

import { useAuth } from "../auth/useAuth";
import { defaultInvitePermissionSelection } from "../auth/coreOpsBaseline";
import {
  deactivateStaff,
  fetchPermissionsCatalogue,
  fetchStaff,
  inviteStaff,
  reactivateStaff,
  resendStaffInvite,
  type PermissionCatalogue,
  type StaffMember,
} from "../../services/staffService";
import { ApiClientError } from "../../services/apiClient";
import { CoreOpsPermissionEditor } from "./CoreOpsPermissionEditor";

import "./SettingsPages.scss";

export function StaffSettingsPage() {
  const { profile } = useAuth();
  const gymId = profile?.current_gym?.id;
  const isOwner = profile?.current_gym?.role === "GYM_OWNER";

  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [catalogue, setCatalogue] = useState<PermissionCatalogue | null>(null);
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  async function reload(id: string) {
    const [staffRes, catRes] = await Promise.all([
      fetchStaff(id),
      fetchPermissionsCatalogue(id),
    ]);
    setStaff(staffRes.data);
    setCatalogue(catRes.data);
    setSelected(defaultInvitePermissionSelection(catRes.data.permissions));
  }

  useEffect(() => {
    if (!gymId || !isOwner) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    reload(gymId)
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Unable to load staff.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [gymId, isOwner]);

  if (!isOwner) {
    return (
      <div className="settings-page">
        <h2>Staff</h2>
        <p>Only the gym owner can manage staff invitations and permissions.</p>
      </div>
    );
  }

  if (!gymId) {
    return (
      <div className="settings-page">
        <h2>Staff</h2>
        <p>No gym selected.</p>
      </div>
    );
  }

  async function onInvite(event: FormEvent) {
    event.preventDefault();
    if (!gymId) return;
    setSubmitting(true);
    setError(null);
    setMessage(null);
    try {
      const result = await inviteStaff(gymId, {
        email,
        full_name: fullName,
        permissions: selected,
      });
      setEmail("");
      setFullName("");
      setMessage(
        result.data.invite_email_sent
          ? "Invitation created and email sent."
          : `Invitation created, but email failed: ${result.data.invite_email_error ?? "unknown error"}`,
      );
      await reload(gymId);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Invite failed.");
    } finally {
      setSubmitting(false);
    }
  }

  function togglePermission(key: string) {
    setSelected((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key],
    );
  }

  return (
    <div className="settings-page">
      <h2>Staff accounts</h2>
      <p className="settings-page__intro">
        Invite one employee by email. Core gym operations permissions are selected by default; you
        may adjust Phase 3B and core_ops grants before sending. Active and invited seats count
        toward the staff limit.
      </p>
      {loading && <p>Loading…</p>}
      {error && <p className="settings-page__error" role="alert">{error}</p>}
      {message && <p className="settings-page__ok">{message}</p>}

      <form className="settings-page__form" onSubmit={onInvite}>
        <h3>Invite employee</h3>
        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </label>
        <label>
          Full name
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
        </label>
        <fieldset>
          <legend>Permissions</legend>
          {catalogue?.permissions.map((item) => (
            <label key={item.key} className="settings-page__check">
              <input
                type="checkbox"
                checked={selected.includes(item.key)}
                onChange={() => togglePermission(item.key)}
                disabled={!item.module_enabled}
              />
              {item.label}
            </label>
          ))}
        </fieldset>
        <button type="submit" disabled={submitting}>
          {submitting ? "Inviting…" : "Send invite"}
        </button>
      </form>

      <section>
        <h3>Current staff</h3>
        {staff.length === 0 ? (
          <p>No employees yet.</p>
        ) : (
          <ul className="settings-page__list">
            {staff.map((member) => (
              <li key={member.id}>
                <div>
                  <strong>{member.full_name ?? member.email}</strong>
                  <span>
                    {member.email} · {member.status}
                  </span>
                  <span>
                    {member.permissions.join(", ") || "No stored permissions"}
                  </span>
                  <CoreOpsPermissionEditor
                    gymId={gymId}
                    member={member}
                    catalogue={catalogue}
                    onSaved={(updated) =>
                      setStaff((prev) =>
                        prev.map((row) => (row.id === updated.id ? updated : row)),
                      )
                    }
                    onError={setError}
                    onMessage={setMessage}
                  />
                </div>
                <div className="settings-page__actions">
                  {member.status === "invited" && (
                    <button
                      type="button"
                      onClick={() =>
                        resendStaffInvite(gymId, member.id)
                          .then(() => setMessage("Invite resent."))
                          .catch((err) =>
                            setError(err instanceof Error ? err.message : "Resend failed."),
                          )
                      }
                    >
                      Resend
                    </button>
                  )}
                  {member.status !== "deactivated" ? (
                    <button
                      type="button"
                      onClick={() =>
                        deactivateStaff(gymId, member.id)
                          .then(() => reload(gymId))
                          .catch((err) =>
                            setError(err instanceof Error ? err.message : "Deactivate failed."),
                          )
                      }
                    >
                      Deactivate
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        reactivateStaff(gymId, member.id)
                          .then(() => reload(gymId))
                          .catch((err) =>
                            setError(err instanceof Error ? err.message : "Reactivate failed."),
                          )
                      }
                    >
                      Reactivate
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
