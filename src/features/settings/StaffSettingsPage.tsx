import { useEffect, useMemo, useState, type FormEvent } from "react";

import { Modal } from "../../components/Modal";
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

function initialsFor(member: StaffMember) {
  const source = (member.full_name || member.email || "?").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function permissionLabels(
  member: StaffMember,
  catalogue: PermissionCatalogue | null,
): string[] {
  const labelMap = new Map(
    (catalogue?.permissions ?? []).map((item) => [item.key, item.label]),
  );
  return member.permissions.map((key) => labelMap.get(key) ?? key);
}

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
  const [showInvite, setShowInvite] = useState(false);

  const inviteGroups = useMemo(() => {
    const groups = new Map<string, PermissionCatalogue["permissions"]>();
    for (const item of catalogue?.permissions ?? []) {
      const key = item.module || "other";
      const list = groups.get(key) ?? [];
      list.push(item);
      groups.set(key, list);
    }
    return Array.from(groups.entries());
  }, [catalogue]);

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
        <p className="settings-page__muted">
          Only the gym owner can manage staff invitations and permissions.
        </p>
      </div>
    );
  }

  if (!gymId) {
    return (
      <div className="settings-page">
        <h2>Staff</h2>
        <p className="settings-page__muted">No gym selected.</p>
      </div>
    );
  }

  function openInvite() {
    setError(null);
    setMessage(null);
    setEmail("");
    setFullName("");
    if (catalogue) {
      setSelected(defaultInvitePermissionSelection(catalogue.permissions));
    }
    setShowInvite(true);
  }

  function closeInvite() {
    setShowInvite(false);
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
      setShowInvite(false);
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
      <div className="settings-page__toolbar">
        <div>
          <h2>Staff accounts</h2>
          <p className="settings-page__intro">
            Invite employees and control what they can do. Active and invited seats count
            toward your staff limit.
          </p>
        </div>
        <div className="settings-page__actions">
          <button type="button" className="button button--sm" onClick={openInvite}>
            Invite employee
          </button>
        </div>
      </div>
      {loading && <p className="settings-page__muted">Loading…</p>}
      {error && (
        <p className="settings-page__error" role="alert">
          {error}
        </p>
      )}
      {message && <p className="settings-page__ok">{message}</p>}

      <section>
        <div className="settings-page__section-head">
          <h3>Current staff</h3>
          {!loading && (
            <span className="settings-page__count">
              {staff.length} {staff.length === 1 ? "person" : "people"}
            </span>
          )}
        </div>
        {staff.length === 0 ? (
          <p className="settings-page__muted">No employees yet.</p>
        ) : (
          <ul className="settings-page__list">
            {staff.map((member) => {
              const labels = permissionLabels(member, catalogue);
              const visible = labels.slice(0, 5);
              const extra = labels.length - visible.length;
              return (
                <li key={member.id} className="settings-page__staff">
                  <div className="settings-page__staff-header">
                    <div className="settings-page__staff-identity">
                      <span className="settings-page__avatar" aria-hidden="true">
                        {initialsFor(member)}
                      </span>
                      <div className="settings-page__staff-meta">
                        <div className="settings-page__staff-title">
                          <strong>{member.full_name ?? member.email}</strong>
                          <span
                            className={`settings-page__status settings-page__status--${member.status}`}
                          >
                            {member.status}
                          </span>
                        </div>
                        <span className="settings-page__email">{member.email}</span>
                      </div>
                    </div>
                    <div className="settings-page__actions">
                      {member.status === "invited" && (
                        <button
                          type="button"
                          className="button button--ghost button--sm"
                          onClick={() =>
                            resendStaffInvite(gymId, member.id)
                              .then(() => setMessage("Invite resent."))
                              .catch((err) =>
                                setError(
                                  err instanceof Error ? err.message : "Resend failed.",
                                ),
                              )
                          }
                        >
                          Resend
                        </button>
                      )}
                      {member.status !== "deactivated" ? (
                        <button
                          type="button"
                          className="button button--ghost button--sm"
                          onClick={() =>
                            deactivateStaff(gymId, member.id)
                              .then(() => reload(gymId))
                              .catch((err) =>
                                setError(
                                  err instanceof Error
                                    ? err.message
                                    : "Deactivate failed.",
                                ),
                              )
                          }
                        >
                          Deactivate
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="button button--sm"
                          onClick={() =>
                            reactivateStaff(gymId, member.id)
                              .then(() => reload(gymId))
                              .catch((err) =>
                                setError(
                                  err instanceof Error
                                    ? err.message
                                    : "Reactivate failed.",
                                ),
                              )
                          }
                        >
                          Reactivate
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="settings-page__perm-row">
                    {labels.length === 0 ? (
                      <span className="settings-page__muted">No permissions assigned</span>
                    ) : (
                      <>
                        {visible.map((label) => (
                          <span key={`${member.id}-${label}`} className="settings-page__chip">
                            {label}
                          </span>
                        ))}
                        {extra > 0 && (
                          <span className="settings-page__chip settings-page__chip--more">
                            +{extra} more
                          </span>
                        )}
                      </>
                    )}
                  </div>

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
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {showInvite && (
        <Modal title="Invite employee" size="lg" onClose={closeInvite}>
          <form className="settings-page__form settings-page__form--modal" onSubmit={onInvite}>
            <div className="settings-page__form-row">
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
            </div>
            <fieldset>
              <legend>Permissions</legend>
              <p className="settings-page__hint">
                Core gym operations are selected by default. Adjust before sending.
              </p>
              <div className="settings-page__permissions settings-page__permissions--grid">
                {inviteGroups.map(([moduleKey, items]) => (
                  <div key={moduleKey} className="settings-page__perm-group">
                    <h4>{moduleKey.replaceAll("_", " ")}</h4>
                    {items.map((item) => (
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
                  </div>
                ))}
              </div>
            </fieldset>
            <div className="settings-page__actions settings-page__actions--end">
              <button
                type="button"
                className="button button--secondary"
                disabled={submitting}
                onClick={closeInvite}
              >
                Cancel
              </button>
              <button className="button" type="submit" disabled={submitting}>
                {submitting ? "Inviting…" : "Send invite"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
