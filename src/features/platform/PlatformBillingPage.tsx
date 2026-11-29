import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { ApiClientError } from "../../services/apiClient";
import {
  fetchPlatformGyms,
  fetchPlatformGymSubscription,
  listPlatformGymInvoices,
  type PlatformGym,
  type PlatformGymSubscription,
  type PlatformSubscriptionInvoice,
} from "../../services/platformService";
import { PlatformInvoiceHistory } from "./PlatformInvoiceHistory";
import { PlatformSubscriptionPanel } from "./PlatformSubscriptionPanel";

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

  if (!gymId) {
    return (
      <div>
        <h3>Subscription billing</h3>
        <p className="platform__muted">
          Choose a gym to manage commercial subscription, invoices, and manual payments.
        </p>
        <form className="platform__toolbar" onSubmit={onSearch}>
          <div className="platform__field">
            <label htmlFor="billing-gym-q">Search gyms</label>
            <input
              id="billing-gym-q"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Name or city"
            />
          </div>
          <button className="platform__button" type="submit">
            Search
          </button>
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
                  <th scope="col">Billing</th>
                </tr>
              </thead>
              <tbody>
                {gyms.map((gym) => (
                  <tr key={gym.id}>
                    <td>{gym.name}</td>
                    <td>{gym.status}</td>
                    <td>{gym.live_active_members}</td>
                    <td>
                      <Link className="platform__link" to={`/platform/billing/${gym.id}`}>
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
      <p className="platform__note">
        <Link className="platform__link" to="/platform/billing">
          ← All gyms
        </Link>
        {" · "}
        <Link className="platform__link" to={`/platform/gyms/${gymId}`}>
          Gym detail
        </Link>
      </p>
      <h3>Billing · {gymName ?? gymId.slice(0, 8)}</h3>
      <p className="platform__muted">
        Operational gym status is separate from commercial subscription status.
      </p>
      {error && (
        <>
          <p className="platform__error">{error}</p>
          <button
            className="platform__button platform__button--ghost"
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
            onChanged={() => {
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
            }}
          />
          <h3>Invoices</h3>
          <PlatformInvoiceHistory gymId={gymId} invoices={invoices} />
          {invoices[0] && (
            <p className="platform__note">
              <button
                className="platform__button platform__button--ghost"
                type="button"
                onClick={() =>
                  navigate(`/platform/billing/${gymId}/invoices/${invoices[0].id}`)
                }
              >
                Open latest invoice
              </button>
            </p>
          )}
        </>
      )}
    </div>
  );
}
