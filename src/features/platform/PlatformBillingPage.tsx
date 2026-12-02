import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { Toast, type ToastTone } from "../../components/Toast";
import { ApiClientError } from "../../services/apiClient";
import {
  fetchPlatformGyms,
  fetchPlatformGymSubscription,
  listPlatformGymInvoices,
  type PlatformGym,
  type PlatformGymSubscription,
  type PlatformSubscriptionInvoice,
} from "../../services/platformService";
import { operationalStatusLabel } from "./platformDisplay";
import { PlatformInvoiceHistory } from "./PlatformInvoiceHistory";
import { PlatformSubscriptionPanel } from "./PlatformSubscriptionPanel";

type ToastState = {
  message: string;
  tone: ToastTone;
};

function gymStatusClass(status: string): string {
  if (status === "suspended") return "platform__status platform__status--suspended";
  if (status === "active") return "platform__status platform__status--active";
  return "platform__status";
}

export function PlatformBillingPage() {
  const { gymId = "" } = useParams();
  const navigate = useNavigate();
  const [gyms, setGyms] = useState<PlatformGym[]>([]);
  const [q, setQ] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [subscription, setSubscription] = useState<PlatformGymSubscription | null>(
    null,
  );
  const [invoices, setInvoices] = useState<PlatformSubscriptionInvoice[]>([]);
  const [gymName, setGymName] = useState<string | null>(null);
  const [loadingList, setLoadingList] = useState(!gymId);
  const [loadingDetail, setLoadingDetail] = useState(Boolean(gymId));
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const dismissToast = useCallback(() => setToast(null), []);

  const loadDetail = useCallback(
    async (signal?: AbortSignal) => {
      if (!gymId) return;
      const [subRes, invRes, gymsRes] = await Promise.all([
        fetchPlatformGymSubscription(gymId, signal),
        listPlatformGymInvoices(gymId, signal),
        fetchPlatformGyms({ page: 1, pageSize: 100 }, signal),
      ]);
      setSubscription(subRes.data.subscription);
      setInvoices(invRes.data.items);
      const match = gymsRes.data.items.find((row) => row.id === gymId);
      setGymName(match?.name ?? null);
    },
    [gymId],
  );

  useEffect(() => {
    if (gymId) return;
    const controller = new AbortController();
    setLoadingList(true);
    setError(null);
    fetchPlatformGyms({ q: q || undefined, page: 1, pageSize: 20 }, controller.signal)
      .then((response) => setGyms(response.data.items))
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(
          err instanceof ApiClientError
            ? err.message
            : err instanceof Error
              ? err.message
              : "Unable to load gyms.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingList(false);
      });
    return () => controller.abort();
  }, [gymId, q]);

  useEffect(() => {
    if (gymId) return;
    const trimmed = searchInput.trim();
    if (trimmed.length === 1) return;
    const nextQ = trimmed.length >= 2 ? trimmed : "";
    if (nextQ === q) return;
    const timer = window.setTimeout(() => setQ(nextQ), 300);
    return () => window.clearTimeout(timer);
  }, [searchInput, q, gymId]);

  useEffect(() => {
    if (!gymId) return;
    const controller = new AbortController();
    setLoadingDetail(true);
    setError(null);
    loadDetail(controller.signal)
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(
          err instanceof ApiClientError
            ? err.message
            : err instanceof Error
              ? err.message
              : "Unable to load gym billing.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingDetail(false);
      });
    return () => controller.abort();
  }, [gymId, loadDetail]);

  function onSearch(event: FormEvent) {
    event.preventDefault();
    setQ(searchInput.trim());
  }

  function refreshDetail() {
    setLoadingDetail(true);
    void loadDetail()
      .catch((err: unknown) => {
        setError(
          err instanceof ApiClientError
            ? err.message
            : err instanceof Error
              ? err.message
              : "Unable to refresh billing.",
        );
      })
      .finally(() => setLoadingDetail(false));
  }

  if (!gymId) {
    return (
      <div>
        {toast && (
          <Toast message={toast.message} tone={toast.tone} onDismiss={dismissToast} />
        )}
        <div className="platform__toolbar">
          <div>
            <h2 className="platform__page-title">Billing</h2>
            <p className="platform__muted">
              Choose a gym to manage commercial subscription, invoices, and payments.
            </p>
          </div>
        </div>

        <form className="platform__toolbar" onSubmit={onSearch}>
          <div className="platform__toolbar-search">
            <div className="platform__field">
              <label htmlFor="billing-gym-q">Search gyms</label>
              <input
                id="billing-gym-q"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Name or city"
              />
            </div>
            <button className="button" type="submit">
              Search
            </button>
          </div>
        </form>

        {error && <p className="platform__error">{error}</p>}
        {loadingList && <p className="platform__muted">Loading gyms…</p>}
        {!loadingList && gyms.length === 0 && (
          <p className="platform__empty">No gyms found.</p>
        )}
        {!loadingList && gyms.length > 0 && (
          <div className="platform__table-wrap">
            <table className="platform__table">
              <thead>
                <tr>
                  <th scope="col">Gym</th>
                  <th scope="col">Operational status</th>
                  <th scope="col">Live members</th>
                  <th scope="col"></th>
                </tr>
              </thead>
              <tbody>
                {gyms.map((gym) => (
                  <tr key={gym.id}>
                    <td>
                      <Link className="platform__link" to={`/platform/billing/${gym.id}`}>
                        {gym.name}
                      </Link>
                    </td>
                    <td>
                      <span className={gymStatusClass(gym.status)}>
                        {operationalStatusLabel(gym.status)}
                      </span>
                    </td>
                    <td>{gym.live_active_members}</td>
                    <td className="platform__table-actions">
                      <Link className="button button--ghost button--sm" to={`/platform/billing/${gym.id}`}>
                        Open billing
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      {toast && (
        <Toast message={toast.message} tone={toast.tone} onDismiss={dismissToast} />
      )}
      <Link className="platform__back" to="/platform/billing">
        <span className="platform__back-arrow" aria-hidden="true">
          ←
        </span>
        Back to billing
      </Link>
      <div className="platform__toolbar">
        <div>
          <h2 className="platform__page-title">Billing · {gymName ?? gymId.slice(0, 8)}</h2>
          <p className="platform__muted">
            Operational gym status is separate from commercial subscription status.
          </p>
        </div>
        <Link className="button button--ghost button--sm" to={`/platform/gyms/${gymId}`}>
          Gym detail
        </Link>
      </div>

      {error && (
        <>
          <p className="platform__error">{error}</p>
          <button
            className="button button--ghost"
            type="button"
            onClick={() => {
              setLoadingDetail(true);
              setError(null);
              void loadDetail()
                .catch((err: unknown) => {
                  setError(
                    err instanceof ApiClientError
                      ? err.message
                      : err instanceof Error
                        ? err.message
                        : "Unable to load gym billing.",
                  );
                })
                .finally(() => setLoadingDetail(false));
            }}
          >
            Retry
          </button>
        </>
      )}
      {loadingDetail && <p className="platform__muted">Loading billing…</p>}

      {!loadingDetail && (
        <>
          <PlatformSubscriptionPanel
            gymId={gymId}
            subscription={subscription}
            onChanged={refreshDetail}
            onToast={(message, tone = "success") => setToast({ message, tone })}
          />
          <section className="platform__form-section">
            <div className="platform__section-head">
              <h3 className="platform__form-section-title">Invoices</h3>
              {invoices[0] && (
                <button
                  className="button button--ghost button--sm"
                  type="button"
                  onClick={() =>
                    navigate(`/platform/billing/${gymId}/invoices/${invoices[0].id}`)
                  }
                >
                  Open latest invoice
                </button>
              )}
            </div>
            <PlatformInvoiceHistory gymId={gymId} invoices={invoices} />
          </section>
        </>
      )}
    </div>
  );
}
