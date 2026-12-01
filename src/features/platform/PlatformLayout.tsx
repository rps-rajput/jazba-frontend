import { useCallback, useEffect, useState } from "react";
import { NavLink, Outlet } from "react-router-dom";

import { ApiClientError } from "../../services/apiClient";
import {
  listSupportAccess,
  type SupportAccessGrant,
} from "../../services/platformService";
import { activeSupportGrants } from "./platformDisplay";

import "./PlatformPage.scss";

export type PlatformOutletContext = {
  grants: SupportAccessGrant[];
  activeGrants: SupportAccessGrant[];
  refreshGrants: () => Promise<void>;
};

export function PlatformLayout() {
  const [grants, setGrants] = useState<SupportAccessGrant[]>([]);
  const [error, setError] = useState<string | null>(null);

  const refreshGrants = useCallback(async () => {
    try {
      const response = await listSupportAccess();
      setGrants(response.data.items);
      setError(null);
    } catch (err: unknown) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to load support sessions.",
      );
    }
  }, []);

  useEffect(() => {
    void refreshGrants();
  }, [refreshGrants]);

  const active = activeSupportGrants(grants);

  return (
    <section className="platform">
      <h2>Platform</h2>
      <p className="platform__intro">
        Super Admin operations. Gym status here is operational (active or suspended) only — not
        subscription or trial state.
      </p>

      {active.length > 0 && (
        <p className="platform__banner" role="status">
          Read-only support session active
          {active.length === 1
            ? ` for gym ${active[0].gym_id.slice(0, 8)}…`
            : ` (${active.length} gyms)`}
          . This does not switch you into a gym-owner account.
        </p>
      )}
      {error && <p className="platform__error">{error}</p>}

      <nav className="platform__nav" aria-label="Platform">
        <NavLink to="/platform" end>
          Dashboard
        </NavLink>
        <NavLink to="/platform/gyms">Gyms</NavLink>
        <NavLink to="/platform/plans">Plans & pricing</NavLink>
        <NavLink to="/platform/billing">Billing</NavLink>
        <NavLink to="/platform/modules">Modules</NavLink>
        <NavLink to="/platform/support">Support sessions</NavLink>
      </nav>

      <Outlet context={{ grants, activeGrants: active, refreshGrants } satisfies PlatformOutletContext} />
    </section>
  );
}
