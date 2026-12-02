import { useCallback, useEffect, useId, useState, type FormEvent } from "react";

import { Modal } from "../../components/Modal";
import { Toast, type ToastTone } from "../../components/Toast";
import {
  fetchPlatformGyms,
  updateGymModules,
  type PlatformGym,
  type PlatformModule,
} from "../../services/platformService";
import { MODULE_LABELS } from "../auth/permissionModules";
import { authorizationErrorMessage } from "../auth/authorizationMessage";
import { useAuth } from "../auth/useAuth";

type ToastState = {
  message: string;
  tone: ToastTone;
};

type PendingToggle = {
  module: PlatformModule;
  nextEnabled: boolean;
};

/** Preferred catalogue order: Core ops → Expenses & refunds → rest. */
const MODULE_ORDER = [
  "core_ops",
  "expenses",
  "inventory",
  "financial_reports",
  "staff_accounts",
] as const;

function moduleDisplayLabel(module: PlatformModule): string {
  return MODULE_LABELS[module.key] ?? module.label;
}

function sortModules(modules: PlatformModule[]): PlatformModule[] {
  return [...modules].sort((a, b) => {
    const ai = MODULE_ORDER.indexOf(a.key as (typeof MODULE_ORDER)[number]);
    const bi = MODULE_ORDER.indexOf(b.key as (typeof MODULE_ORDER)[number]);
    const aRank = ai === -1 ? MODULE_ORDER.length : ai;
    const bRank = bi === -1 ? MODULE_ORDER.length : bi;
    if (aRank !== bRank) return aRank - bRank;
    return moduleDisplayLabel(a).localeCompare(moduleDisplayLabel(b));
  });
}

function ModuleSwitch({
  checked,
  disabled,
  labelledBy,
  onToggle,
}: {
  checked: boolean;
  disabled?: boolean;
  labelledBy: string;
  onToggle: () => void;
}) {
  const switchId = useId();
  return (
    <button
      id={switchId}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelledBy}
      className={`platform-modules__switch${checked ? " is-on" : ""}${
        disabled ? " is-busy" : ""
      }`}
      disabled={disabled}
      onClick={onToggle}
    >
      <span className="platform-modules__switch-track" aria-hidden="true">
        <span className="platform-modules__switch-thumb" />
      </span>
      <span className="platform-modules__switch-label">
        {checked ? "On" : "Off"}
      </span>
    </button>
  );
}

export function PlatformModulesPage() {
  const { isPlatformAdmin } = useAuth();
  const [gyms, setGyms] = useState<PlatformGym[]>([]);
  const [selectedGymId, setSelectedGymId] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState<PendingToggle | null>(null);
  const [reason, setReason] = useState("");
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const dismissToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!isPlatformAdmin) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    fetchPlatformGyms({ pageSize: 100 })
      .then((res) => {
        if (cancelled) return;
        setGyms(res.data.items);
        if (res.data.items[0]) setSelectedGymId(res.data.items[0].id);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(authorizationErrorMessage(err, "Unable to load gyms."));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isPlatformAdmin]);

  const selected = gyms.find((gym) => gym.id === selectedGymId) ?? null;
  const orderedModules = selected ? sortModules(selected.modules) : [];
  const enabledCount = orderedModules.filter((module) => module.enabled).length;
  const totalCount = orderedModules.length;

  function openToggle(module: PlatformModule) {
    setPending({ module, nextEnabled: !module.enabled });
    setReason("");
    setConfirmError(null);
    setError(null);
  }

  function closeConfirm() {
    if (saving) return;
    setPending(null);
    setReason("");
    setConfirmError(null);
  }

  async function confirmToggle(event: FormEvent) {
    event.preventDefault();
    if (!selected || !pending) return;
    if (!reason.trim()) {
      setConfirmError("A non-empty reason is required.");
      return;
    }
    setSaving(true);
    setConfirmError(null);
    try {
      const result = await updateGymModules(selected.id, {
        reason: reason.trim(),
        modules: [
          {
            key: pending.module.key,
            enabled: pending.nextEnabled,
            usage_limit: pending.module.usage_limit,
          },
        ],
      });
      setGyms((prev) =>
        prev.map((gym) =>
          gym.id === selected.id ? { ...gym, modules: result.data.modules } : gym,
        ),
      );
      setToast({
        tone: "success",
        message: `${moduleDisplayLabel(pending.module)} ${
          pending.nextEnabled ? "enabled" : "disabled"
        }.`,
      });
      setPending(null);
      setReason("");
    } catch (err) {
      setConfirmError(authorizationErrorMessage(err, "Update failed."));
    } finally {
      setSaving(false);
    }
  }

  if (!isPlatformAdmin) {
    return (
      <div>
        <h2 className="platform__page-title">Modules</h2>
        <p className="platform__error">Platform Super Admin access is required.</p>
      </div>
    );
  }

  return (
    <div className="platform-modules">
      {toast && (
        <Toast message={toast.message} tone={toast.tone} onDismiss={dismissToast} />
      )}

      <header className="platform-modules__header">
        <div>
          <h2 className="platform__page-title">Modules</h2>
          <p className="platform__muted">
            Turn Level-1 capabilities on or off for a gym. Disabled modules are hidden for owners
            and employees.
          </p>
        </div>
        <div className="platform-modules__gym">
          <label htmlFor="modules-gym">Gym</label>
          <select
            id="modules-gym"
            value={selectedGymId}
            disabled={loading || gyms.length === 0}
            onChange={(event) => setSelectedGymId(event.target.value)}
          >
            {gyms.length === 0 && <option value="">No gyms</option>}
            {gyms.map((gym) => (
              <option key={gym.id} value={gym.id}>
                {gym.name}
              </option>
            ))}
          </select>
        </div>
      </header>

      {loading && <p className="platform__muted">Loading modules…</p>}
      {error && (
        <p className="platform__error" role="alert">
          {error}
        </p>
      )}

      {!loading && selected && (
        <>
          <div className="platform-modules__context" aria-live="polite">
            <span className="platform-modules__context-label">Managing</span>
            <span className="platform-modules__context-gym">{selected.name}</span>
            <span className="platform-modules__context-count">
              {totalCount === 0
                ? "No modules"
                : `${enabledCount} / ${totalCount} on`}
            </span>
          </div>

          <section className="platform-modules__panel" aria-labelledby="modules-panel-title">
            <div className="platform-modules__panel-head">
              <h3 id="modules-panel-title">Capabilities</h3>
              <p>Toggle modules for the selected gym</p>
            </div>

            {orderedModules.length === 0 ? (
              <p className="platform__empty">No modules available for this gym.</p>
            ) : (
              <ul className="platform-modules__rows">
                {orderedModules.map((module) => {
                  const labelId = `module-label-${module.key}`;
                  const busy = saving && pending?.module.key === module.key;
                  const label = moduleDisplayLabel(module);
                  return (
                    <li key={module.key} className="platform-modules__row">
                      <div className="platform-modules__copy">
                        <p id={labelId} className="platform-modules__name">
                          {label}
                        </p>
                        <p className="platform-modules__key">
                          <code>{module.key}</code>
                          {module.usage_limit != null ? (
                            <span> · limit {module.usage_limit}</span>
                          ) : null}
                        </p>
                      </div>
                      <ModuleSwitch
                        checked={module.enabled}
                        disabled={busy || saving}
                        labelledBy={labelId}
                        onToggle={() => openToggle(module)}
                      />
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}

      {!loading && !selected && gyms.length === 0 && (
        <p className="platform__empty">No gyms found.</p>
      )}

      {pending && selected && (
        <Modal
          title={`${pending.nextEnabled ? "Enable" : "Disable"} ${moduleDisplayLabel(pending.module)}?`}
          size="sm"
          onClose={closeConfirm}
        >
          <form className="platform__panel platform__panel--flush" onSubmit={(event) => void confirmToggle(event)}>
            <p className="platform__muted">
              {pending.nextEnabled
                ? `Enable “${moduleDisplayLabel(pending.module)}” for ${selected.name}. Owners and employees will regain access.`
                : `Disable “${moduleDisplayLabel(pending.module)}” for ${selected.name}. Owners and employees will lose access to this module.`}
            </p>
            {confirmError && (
              <p className="platform__error" role="alert">
                {confirmError}
              </p>
            )}
            <div className="platform__field">
              <label htmlFor="modules-confirm-reason">
                Reason <span className="platform__required" aria-hidden="true">*</span>
              </label>
              <textarea
                id="modules-confirm-reason"
                rows={3}
                value={reason}
                autoFocus
                onChange={(event) => setReason(event.target.value)}
              />
            </div>
            <div className="platform__actions platform__actions--end">
              <button
                className="button button--ghost"
                type="button"
                disabled={saving}
                onClick={closeConfirm}
              >
                Cancel
              </button>
              <button
                className={pending.nextEnabled ? "button" : "button button--danger"}
                type="submit"
                disabled={saving}
              >
                {saving
                  ? "Saving…"
                  : pending.nextEnabled
                    ? "Enable module"
                    : "Disable module"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
