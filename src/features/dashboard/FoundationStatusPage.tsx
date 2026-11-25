import { useEffect, useState } from "react";

import { env, isSupabaseConfigured } from "../../lib/env";
import { ApiClientError } from "../../services/apiClient";
import { fetchHealth } from "../../services/healthService";
import type { HealthData } from "../../types/api";

import "./FoundationStatusPage.scss";

type LoadState =
  | { status: "loading" }
  | { status: "ready"; health: HealthData }
  | { status: "error"; message: string };

export function FoundationStatusPage() {
  const [state, setState] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;

    fetchHealth()
      .then((response) => {
        if (!cancelled) {
          setState({ status: "ready", health: response.data });
        }
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        const message =
          error instanceof ApiClientError
            ? error.message
            : error instanceof Error
              ? error.message
              : "Unable to reach the API.";
        setState({ status: "error", message });
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="foundation-status">
      <h2>Foundation status</h2>
      <p>
        This screen verifies the frontend shell, API client, and public Supabase configuration
        placeholders. Business features are intentionally not implemented yet.
      </p>

      <dl className="foundation-status__grid">
        <div>
          <dt>API base URL</dt>
          <dd>{env.apiBaseUrl}</dd>
        </div>
        <div>
          <dt>Supabase client</dt>
          <dd>{isSupabaseConfigured() ? "configured (anon key)" : "pending project values"}</dd>
        </div>
        <div>
          <dt>Backend health</dt>
          <dd>
            {state.status === "loading" && "Checking…"}
            {state.status === "error" && <span className="is-error">{state.message}</span>}
            {state.status === "ready" && (
              <span className={state.health.database === "up" ? "is-ok" : "is-warn"}>
                {state.health.status} · database {state.health.database} · auth{" "}
                {state.health.auth_configured ? "configured" : "pending"}
              </span>
            )}
          </dd>
        </div>
      </dl>
    </section>
  );
}
