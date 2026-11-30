import { useEffect, useState } from "react";

import { useAuth } from "../auth/useAuth";
import {
  fetchPlatformGyms,
  updateGymModules,
  type PlatformGym,
} from "../../services/platformService";

import "./SettingsPages.scss";

export function PlatformModulesPage() {
  const { isPlatformAdmin } = useAuth();
  const [gyms, setGyms] = useState<PlatformGym[]>([]);
  const [selectedGymId, setSelectedGymId] = useState<string>("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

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
        if (!cancelled) setError(err instanceof Error ? err.message : "Unable to load gyms.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isPlatformAdmin]);

  if (!isPlatformAdmin) {
    return (
      <div className="settings-page">
        <h2>Platform</h2>
        <p>Platform Super Admin access is required.</p>
      </div>
    );
  }

  const selected = gyms.find((gym) => gym.id === selectedGymId);

  async function toggleModule(key: string, enabled: boolean) {
    if (!selected) return;
    setError(null);
    setMessage(null);
    if (!reason.trim()) {
      setError("Reason is required before changing modules.");
      return;
    }
    try {
      const result = await updateGymModules(selected.id, {
        reason: reason.trim(),
        modules: selected.modules.map((module) =>
          module.key === key
            ? { key, enabled, usage_limit: module.usage_limit }
            : {
                key: module.key,
                enabled: module.enabled,
                usage_limit: module.usage_limit,
              },
        ),
      });
      setGyms((prev) =>
        prev.map((gym) =>
          gym.id === selected.id ? { ...gym, modules: result.data.modules } : gym,
        ),
      );
      setMessage("Modules updated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    }
  }

  return (
    <div className="settings-page">
      <h2>Platform modules</h2>
      <p className="settings-page__intro">
        Enable or disable Level-1 modules per gym (including Core gym operations). Disabling blocks owners and employees.
      </p>
      {loading && <p>Loading…</p>}
      {error && <p className="settings-page__error" role="alert">{error}</p>}
      {message && <p className="settings-page__ok">{message}</p>}

      <label>
        Gym
        <select value={selectedGymId} onChange={(e) => setSelectedGymId(e.target.value)}>
          {gyms.map((gym) => (
            <option key={gym.id} value={gym.id}>
              {gym.name}
            </option>
          ))}
        </select>
      </label>

      <label>
        Change reason
        <input value={reason} onChange={(e) => setReason(e.target.value)} required />
      </label>

      {selected && (
        <ul className="settings-page__list">
          {selected.modules.map((module) => (
            <li key={module.key}>
              <div>
                <strong>{module.label}</strong>
                <span>
                  {module.key}
                  {module.usage_limit != null ? ` · limit ${module.usage_limit}` : ""}
                </span>
              </div>
              <button type="button" onClick={() => void toggleModule(module.key, !module.enabled)}>
                {module.enabled ? "Disable" : "Enable"}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
