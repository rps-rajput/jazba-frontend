import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { Modal } from "../../components/Modal";
import { Toast, type ToastTone } from "../../components/Toast";
import { ApiClientError } from "../../services/apiClient";
import {
  activatePlatformGym,
  fetchPlatformGyms,
  suspendPlatformGym,
  type PlatformGym,
  type PlatformGymListMeta,
  type PlatformGymUpdateResult,
} from "../../services/platformService";
import { PlatformAddGymForm } from "./PlatformAddGymForm";
import { PlatformEditGymForm } from "./PlatformEditGymForm";
import { useIsPhone } from "../../lib/useIsPhone";
import { operationalStatusLabel, ownerContact, reasonIsValid } from "./platformDisplay";

type PendingAction = {
  gym: PlatformGym;
  kind: "activate" | "suspend";
};

type ToastState = {
  message: string;
  tone: ToastTone;
};

function statusClass(status: string): string {
  if (status === "suspended") return "platform__status platform__status--suspended";
  if (status === "active") return "platform__status platform__status--active";
  return "platform__status";
}

export function PlatformGymsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [qInput, setQInput] = useState(searchParams.get("q") ?? "");
  const q = searchParams.get("q") ?? "";
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const [items, setItems] = useState<PlatformGym[]>([]);
  const [meta, setMeta] = useState<PlatformGymListMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [editing, setEditing] = useState<PlatformGym | null>(null);
  const [showAddGym, setShowAddGym] = useState(false);
  const [reason, setReason] = useState("");
  const [statusError, setStatusError] = useState<string | null>(null);
  const isPhone = useIsPhone();
  const [saving, setSaving] = useState(false);

  function editSuccessMessage(updated: PlatformGymUpdateResult) {
    if (updated.invite_email_sent) {
      return `${updated.name} details updated. Owner invite sent to the new email.`;
    }
    if (updated.invite_email_error) {
      return `${updated.name} details updated, but owner invite failed: ${updated.invite_email_error}`;
    }
    return `${updated.name} details updated.`;
  }

  const reloadGyms = useCallback(
    (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      return fetchPlatformGyms({ q: q || undefined, page, pageSize: 20 }, signal)
        .then((response) => {
          setItems(response.data.items);
          setMeta(response.meta as PlatformGymListMeta);
        })
        .catch((err: unknown) => {
          if (signal?.aborted) return;
          setError(
            err instanceof ApiClientError
              ? err.message
              : err instanceof Error
                ? err.message
                : "Unable to load gyms.",
          );
        })
        .finally(() => {
          if (!signal?.aborted) setLoading(false);
        });
    },
    [q, page],
  );

  useEffect(() => {
    const controller = new AbortController();
    void reloadGyms(controller.signal);
    return () => controller.abort();
  }, [reloadGyms]);

  const commitSearch = useCallback(
    (nextQ: string) => {
      const trimmed = nextQ.trim();
      setSearchParams((prev) => {
        const params = new URLSearchParams(prev);
        if (trimmed) params.set("q", trimmed);
        else params.delete("q");
        params.set("page", "1");
        return params;
      });
    },
    [setSearchParams],
  );

  useEffect(() => {
    const trimmed = qInput.trim();
    // Auto-search from 2+ characters; clearing the field resets the list.
    if (trimmed.length === 1) return;
    const nextQ = trimmed.length >= 2 ? trimmed : "";
    if (nextQ === q) return;
    const timer = window.setTimeout(() => {
      commitSearch(nextQ);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [qInput, q, commitSearch]);

  function applySearch(event: FormEvent) {
    event.preventDefault();
    commitSearch(qInput);
  }

  function goToPage(next: number) {
    const params = new URLSearchParams(searchParams);
    params.set("page", String(next));
    setSearchParams(params);
  }

  function closeStatusDialog() {
    setPending(null);
    setReason("");
    setStatusError(null);
  }

  async function confirmAction() {
    if (!pending) return;
    if (!reasonIsValid(reason)) {
      setStatusError("A non-empty reason is required.");
      return;
    }
    setSaving(true);
    setStatusError(null);
    setError(null);
    try {
      const result =
        pending.kind === "suspend"
          ? await suspendPlatformGym(pending.gym.id, reason.trim())
          : await activatePlatformGym(pending.gym.id, reason.trim());
      setItems((prev) => prev.map((gym) => (gym.id === result.data.id ? result.data : gym)));
      setToast({
        tone: pending.kind === "suspend" ? "danger" : "success",
        message:
          pending.kind === "suspend"
            ? `${pending.gym.name} is now operationally suspended.`
            : `${pending.gym.name} is now operationally active.`,
      });
      closeStatusDialog();
    } catch (err: unknown) {
      setStatusError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to update gym status.",
      );
    } finally {
      setSaving(false);
    }
  }

  const dismissToast = useCallback(() => setToast(null), []);

  return (
    <div>
      {toast && (
        <Toast message={toast.message} tone={toast.tone} onDismiss={dismissToast} />
      )}
      <div className="platform__toolbar">
        <div>
          <h2 className="platform__page-title">Gyms</h2>
          <p className="platform__muted">
            Operational status only. Trial and subscription state are not shown in this milestone.
          </p>
        </div>
        <button
          className="button"
          type="button"
          onClick={() => {
            setShowAddGym(true);
            setEditing(null);
            setPending(null);
          }}
        >
          Add gym
        </button>
      </div>

      {showAddGym && (
        <Modal title="Add gym" size="xl" onClose={() => setShowAddGym(false)}>
          <PlatformAddGymForm
            embedded
            onCreated={() => {
              void reloadGyms();
              setShowAddGym(false);
            }}
            onCancel={() => setShowAddGym(false)}
          />
        </Modal>
      )}

      <form className="platform__toolbar" onSubmit={applySearch}>
        <div className="platform__toolbar-search">
          <div className="platform__field">
            <label htmlFor="platform-gym-q">Search</label>
            <input
              id="platform-gym-q"
              value={qInput}
              placeholder="Gym name, phone, email, or city"
              onChange={(event) => setQInput(event.target.value)}
            />
          </div>
          <button className="button" type="submit">
            Search
          </button>
        </div>
      </form>

      {error && <p className="platform__error">{error}</p>}
      {loading && <p className="platform__muted">Loading gyms…</p>}
      {!loading && items.length === 0 && <p className="platform__empty">No gyms found.</p>}

      {editing && (
        <Modal
          title="Edit gym details"
          size="lg"
          onClose={() => setEditing(null)}
        >
          <PlatformEditGymForm
            embedded
            gym={editing}
            onSaved={(updated) => {
              setItems((prev) => prev.map((gym) => (gym.id === updated.id ? updated : gym)));
              setToast({ tone: "success", message: editSuccessMessage(updated) });
              setEditing(null);
              setError(null);
            }}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}

      {pending && (
        <Modal
          title={`${pending.kind === "suspend" ? "Suspend" : "Activate"} ${pending.gym.name}?`}
          size="sm"
          labelledBy="status-dialog-title"
          onClose={closeStatusDialog}
        >
          <div className="platform__panel platform__panel--flush">
            <p className="platform__muted">
              This changes operational gym status only. It does not start, expire, or alter a
              subscription trial.
            </p>
            {statusError && <p className="platform__error">{statusError}</p>}
            <div className="platform__field">
              <label htmlFor="status-reason">Reason</label>
              <textarea
                id="status-reason"
                value={reason}
                required
                rows={3}
                onChange={(event) => setReason(event.target.value)}
              />
            </div>
            <div className="platform__actions platform__actions--end">
              <button
                className="button button--secondary"
                type="button"
                disabled={saving}
                onClick={closeStatusDialog}
              >
                Cancel
              </button>
              <button
                className={pending.kind === "suspend" ? "button button--danger" : "button"}
                type="button"
                disabled={saving}
                onClick={() => void confirmAction()}
              >
                Confirm {pending.kind}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {!loading && items.length > 0 && (
        <>
        {isPhone && (
        <ul className="jazba-cards platform__cards">
          {items.map((gym) => (
            <li key={gym.id} className="jazba-card">
              <div className="jazba-card__title">
                <Link className="platform__link" to={`/platform/gyms/${gym.id}`}>
                  {gym.name}
                </Link>
                <span className={statusClass(gym.status)}>
                  {operationalStatusLabel(gym.status)}
                </span>
              </div>
              <dl>
                <div className="jazba-card__row">
                  <dt>Live active members</dt>
                  <dd>{gym.live_active_members}</dd>
                </div>
                <div className="jazba-card__row">
                  <dt>Owner / contact</dt>
                  <dd>{ownerContact(gym.owner)}</dd>
                </div>
              </dl>
              <div className="jazba-card__actions">
                <button
                  className="button button--ghost button--sm"
                  type="button"
                  onClick={() => {
                    setEditing(gym);
                    setPending(null);
                    setShowAddGym(false);
                    setError(null);
                  }}
                >
                  Edit
                </button>
                {gym.status === "suspended" ? (
                  <button
                    className="button button--sm"
                    type="button"
                    onClick={() => {
                      setPending({ gym, kind: "activate" });
                      setEditing(null);
                      setReason("");
                      setError(null);
                    }}
                  >
                    Activate
                  </button>
                ) : (
                  <button
                    className="button button--danger button--sm"
                    type="button"
                    onClick={() => {
                      setPending({ gym, kind: "suspend" });
                      setEditing(null);
                      setReason("");
                      setError(null);
                    }}
                  >
                    Suspend
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
        )}
        {!isPhone && (
        <div className="platform__table-wrap jazba-desktop-table">
          <table className="platform__table">
            <thead>
              <tr>
                <th>Gym</th>
                <th>Live active members</th>
                <th>Operational status</th>
                <th>Owner / contact</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {items.map((gym) => (
                <tr key={gym.id}>
                  <td>
                    <Link className="platform__link" to={`/platform/gyms/${gym.id}`}>
                      {gym.name}
                    </Link>
                  </td>
                  <td>{gym.live_active_members}</td>
                  <td>
                    <span className={statusClass(gym.status)}>
                      {operationalStatusLabel(gym.status)}
                    </span>
                  </td>
                  <td>{ownerContact(gym.owner)}</td>
                  <td>
                    <div className="platform__actions platform__actions--inline">
                      <button
                        className="button button--ghost button--sm"
                        type="button"
                        onClick={() => {
                          setEditing(gym);
                          setPending(null);
                          setShowAddGym(false);
                          setError(null);
                        }}
                      >
                        Edit
                      </button>
                      {gym.status === "suspended" ? (
                        <button
                          className="button button--sm"
                          type="button"
                          onClick={() => {
                            setPending({ gym, kind: "activate" });
                            setEditing(null);
                            setReason("");
                            setError(null);
                          }}
                        >
                          Activate
                        </button>
                      ) : (
                        <button
                          className="button button--danger button--sm"
                          type="button"
                          onClick={() => {
                            setPending({ gym, kind: "suspend" });
                            setEditing(null);
                            setReason("");
                            setError(null);
                          }}
                        >
                          Suspend
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        )}
        </>
      )}

      {meta && meta.total_pages > 1 && (
        <div className="platform__pager">
          <button
            className="button button--ghost"
            type="button"
            disabled={page <= 1}
            onClick={() => goToPage(page - 1)}
          >
            Previous
          </button>
          <span>
            Page {meta.page} of {meta.total_pages}
          </span>
          <button
            className="button button--ghost"
            type="button"
            disabled={page >= meta.total_pages}
            onClick={() => goToPage(page + 1)}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
