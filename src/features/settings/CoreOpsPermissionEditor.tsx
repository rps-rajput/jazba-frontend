import { useEffect, useState } from "react";

import {
  CORE_OPS_BASELINE_PERMISSION_KEYS,
  type CoreOpsBaselineKey,
} from "../auth/coreOpsBaseline";
import { useModuleEnabled } from "../auth/usePermission";
import {
  replaceStaffCoreOpsPermissions,
  type PermissionCatalogue,
  type StaffMember,
} from "../../services/staffService";
import { ApiClientError } from "../../services/apiClient";

const GROUPS: Array<{ title: string; keys: CoreOpsBaselineKey[] }> = [
  {
    title: "Members",
    keys: ["members.view", "members.create", "members.manage"],
  },
  {
    title: "Memberships",
    keys: [
      "memberships.view",
      "memberships.enroll",
      "memberships.renew",
      "memberships.manage",
    ],
  },
  {
    title: "Plans",
    keys: ["plans.view"],
  },
  {
    title: "Payments",
    keys: ["payments.view", "payments.record"],
  },
  {
    title: "Attendance",
    keys: ["attendance.view", "attendance.record", "attendance.edit"],
  },
];

function coreOpsFromMember(member: StaffMember): string[] {
  const set = new Set<string>(CORE_OPS_BASELINE_PERMISSION_KEYS);
  return member.permissions.filter((key) => set.has(key)).sort();
}

type Props = {
  gymId: string;
  member: StaffMember;
  catalogue: PermissionCatalogue | null;
  onSaved: (member: StaffMember) => void;
  onError: (message: string | null) => void;
  onMessage: (message: string | null) => void;
};

export function CoreOpsPermissionEditor({
  gymId,
  member,
  catalogue,
  onSaved,
  onError,
  onMessage,
}: Props) {
  const coreOpsEnabled = useModuleEnabled("core_ops");
  const persisted = coreOpsFromMember(member);
  const [draft, setDraft] = useState<string[]>(persisted);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(coreOpsFromMember(member));
  }, [member.id, member.permissions]);

  if (member.status === "deactivated") {
    return null;
  }

  const labels = new Map(
    (catalogue?.permissions ?? [])
      .filter((p) => p.module === "core_ops")
      .map((p) => [p.key, p.label]),
  );
  const moduleDisabled =
    !coreOpsEnabled ||
    catalogue?.modules.some((m) => m.key === "core_ops" && m.enabled === false);
  const grantedCount = persisted.length;

  function toggle(key: string) {
    setDraft((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key],
    );
  }

  async function onSave() {
    if (saving) return;
    setSaving(true);
    onError(null);
    onMessage(null);
    try {
      const result = await replaceStaffCoreOpsPermissions(gymId, member.id, draft);
      const next: StaffMember = {
        ...result.data,
        permissions: result.data.permissions,
      };
      onSaved(next);
      setDraft(
        result.data.core_ops_permissions?.slice().sort() ?? coreOpsFromMember(next),
      );
      onMessage("Core gym operations permissions updated.");
    } catch (err) {
      // Keep draft; do not treat as persisted until server confirms.
      onError(err instanceof ApiClientError ? err.message : "Permission update failed.");
    } finally {
      setSaving(false);
    }
  }

  function onCancel() {
    setDraft(persisted);
    setOpen(false);
  }

  return (
    <div className="settings-page__core-ops">
      <button
        type="button"
        className="button button--ghost button--sm"
        onClick={() => setOpen((value) => !value)}
      >
        {open
          ? "Hide core ops"
          : `Edit core ops permissions${grantedCount ? ` · ${grantedCount}` : ""}`}
      </button>
      {open && (
        <div className="settings-page__core-ops-panel">
          {moduleDisabled && (
            <p className="settings-page__error" role="status">
              Core gym operations module is disabled for this gym. Grants can still be
              stored, but owners and employees cannot use core_ops actions while it is
              off.
            </p>
          )}
          <div className="settings-page__core-ops-grid">
            {GROUPS.map((group) => (
              <fieldset key={group.title}>
                <legend>{group.title}</legend>
                {group.keys.map((key) => (
                  <label key={key} className="settings-page__check">
                    <input
                      type="checkbox"
                      checked={draft.includes(key)}
                      onChange={() => toggle(key)}
                      disabled={saving}
                    />
                    {labels.get(key) ?? key}
                  </label>
                ))}
              </fieldset>
            ))}
          </div>
          <div className="settings-page__actions settings-page__actions--end">
            <button
              type="button"
              className="button button--secondary button--sm"
              onClick={onCancel}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="button"
              className="button button--sm"
              onClick={onSave}
              disabled={saving}
            >
              {saving ? "Saving…" : "Save core ops"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
