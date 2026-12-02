import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { Modal } from "../../components/Modal";
import { ApiClientError } from "../../services/apiClient";
import {
  fetchPlatformMetrics,
  type PlatformMetrics,
} from "../../services/platformService";
import { PlatformAddGymForm } from "./PlatformAddGymForm";
import { operationalStatusLabel } from "./platformDisplay";

import "../dashboard/DashboardPage.scss";

export function PlatformDashboardPage() {
  const [metrics, setMetrics] = useState<PlatformMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAddGym, setShowAddGym] = useState(false);

  const loadMetrics = useCallback((signal?: AbortSignal) => {
    setLoading(true);
    fetchPlatformMetrics(signal)
      .then((response) => {
        setMetrics(response.data);
        setError(null);
      })
      .catch((err: unknown) => {
        if (signal?.aborted) return;
        setError(
          err instanceof ApiClientError
            ? err.message
            : err instanceof Error
              ? err.message
              : "Unable to load platform metrics.",
        );
      })
      .finally(() => {
        if (!signal?.aborted) setLoading(false);
      });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadMetrics(controller.signal);
    return () => controller.abort();
  }, [loadMetrics]);

  return (
    <div>
      <div className="platform__toolbar">
        <div>
          <h2 className="platform__page-title">Dashboard</h2>
          <p className="platform__muted">
            Operational gym counts and live active members. Subscription revenue is not available
            until billing is implemented.
          </p>
        </div>
        <button className="button" type="button" onClick={() => setShowAddGym(true)}>
          Add gym
        </button>
      </div>

      {showAddGym && (
        <Modal title="Add gym" size="xl" onClose={() => setShowAddGym(false)}>
          <PlatformAddGymForm
            embedded
            onCreated={() => {
              loadMetrics();
              setShowAddGym(false);
            }}
            onCancel={() => setShowAddGym(false)}
          />
        </Modal>
      )}

      {loading && <p className="platform__muted">Loading metrics…</p>}
      {error && <p className="platform__error">{error}</p>}
      {!loading && !error && !metrics && <p className="platform__empty">No metrics yet.</p>}

      {metrics && (
        <>
          <section className="platform-dashboard__metrics">
            <div className="dashboard__metrics">
              <div className="dashboard__metric dashboard__metric--static">
                <span className="dashboard__metric-label">Total gyms</span>
                <span className="dashboard__metric-value">{metrics.total_gyms}</span>
              </div>
              <div className="dashboard__metric dashboard__metric--static">
                <span className="dashboard__metric-label">Operationally active</span>
                <span className="dashboard__metric-value">{metrics.active_gyms}</span>
              </div>
              <div className="dashboard__metric dashboard__metric--static">
                <span className="dashboard__metric-label">Suspended</span>
                <span className="dashboard__metric-value">{metrics.suspended_gyms}</span>
              </div>
              <div className="dashboard__metric dashboard__metric--static">
                <span className="dashboard__metric-label">Live active members</span>
                <span className="dashboard__metric-value">
                  {metrics.aggregate_live_active_members}
                </span>
              </div>
            </div>
          </section>

          {metrics.gym_wise.length > 0 && (
            <section className="platform-dashboard__gyms">
              <h3 className="platform__form-section-title">Gyms</h3>
              <div className="platform__table-wrap">
                <table className="platform__table">
                  <thead>
                    <tr>
                      <th>Gym</th>
                      <th>Operational status</th>
                      <th>Live active members</th>
                      <th>As of</th>
                    </tr>
                  </thead>
                  <tbody>
                    {metrics.gym_wise.map((row) => (
                      <tr key={row.gym_id}>
                        <td>
                          <Link className="platform__link" to={`/platform/gyms/${row.gym_id}`}>
                            {row.name}
                          </Link>
                        </td>
                        <td>{operationalStatusLabel(row.status)}</td>
                        <td>{row.live_active_members}</td>
                        <td>{row.as_of_date}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
