import { useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { ApiClientError } from "../../services/apiClient";
import {
  activatePlatformGym,
  fetchPlatformGyms,
  suspendPlatformGym,
  type PlatformGym,
  type PlatformGymListMeta,
  type PlatformGymUpdateResult,
} from "../../services/platformService";
import { PlatformEditGymForm } from "./PlatformEditGymForm";
import { operationalStatusLabel, ownerContact, reasonIsValid } from "./platformDisplay";

type PendingAction = {
  gym: PlatformGym;
  kind: "activate" | "suspend";
};

export function PlatformGymsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [qInput, setQInput] = useState(searchParams.get("q") ?? "");
  const q = searchParams.get("q") ?? "";
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const [items, setItems] = useState<PlatformGym[]>([]);
  const [meta, setMeta] = useState<PlatformGymListMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [editing, setEditing] = useState<PlatformGym | null>(null);
  const [reason, setReason] = useState("");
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

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    fetchPlatformGyms({ q: q || undefined, page, pageSize: 20 }, controller.signal)
      .then((response) => {
        setItems(response.data.items);
        setMeta(response.meta as PlatformGymListMeta);
      })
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
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [q, page]);

  function applySearch(event: FormEvent) {
    event.preventDefault();
    const params = new URLSearchParams(searchParams);
    if (qInput.trim()) params.set("q", qInput.trim());
    else params.delete("q");
    params.set("page", "1");
    setSearchParams(params);
  }

  function goToPage(next: number) {
    const params = new URLSearchParams(searchParams);
    params.set("page", String(next));
    setSearchParams(params);
  }

  async function confirmAction() {
    if (!pending) return;
    if (!reasonIsValid(reason)) {
      setError("A non-empty reason is required.");
      return;
    }
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const result =
        pending.kind === "suspend"
          ? await suspendPlatformGym(pending.gym.id, reason.trim())
          : await activatePlatformGym(pending.gym.id, reason.trim());
      setItems((prev) => prev.map((gym) => (gym.id === result.data.id ? result.data : gym)));
      setMessage(
        pending.kind === "suspend"
          ? `${pending.gym.name} is now operationally suspended.`
          : `${pending.gym.name} is now operationally active.`,
      );
      setPending(null);
      setReason("");
    } catch (err: unknown) {
      setError(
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

  return (
    <div>
      <h3>Gyms</h3>
      <p className="platform__muted">
        Operational status only. Trial and subscription state are not shown in this milestone.
      </p>

      <form className="platform__toolbar" onSubmit={applySearch}>
        <div className="platform__field">
          <label htmlFor="platform-gym-q">Search</label>
          <input
            id="platform-gym-q"
            value={qInput}
            placeholder="Gym name, phone, email, or city"
            onChange={(event) => setQInput(event.target.value)}
          />
        </div>
        <button className="platform__button" type="submit">
          Search
        </button>
      </form>

      {error && <p className="platform__error">{error}</p>}
      {message && <p className="platform__ok">{message}</p>}
      {loading && <p className="platform__muted">Loading gyms…</p>}
      {!loading && items.length === 0 && <p className="platform__empty">No gyms found.</p>}

      {editing && (
        <PlatformEditGymForm
          gym={editing}
          onSaved={(updated) => {
            setItems((prev) => prev.map((gym) => (gym.id === updated.id ? updated : gym)));
            setMessage(editSuccessMessage(updated));
            setEditing(null);
            setError(null);
          }}
          onCancel={() => setEditing(null)}
        />
      )}

      {pending && (
        <div className="platform__dialog" role="dialog" aria-labelledby="status-dialog-title">
          <h3 id="status-dialog-title">
            {pending.kind === "suspend" ? "Suspend" : "Activate"} {pending.gym.name}?
          </h3>
          <p className="platform__muted">
            This changes operational gym status only. It does not start, expire, or alter a
            subscription trial.
          </p>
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
          <div className="platform__actions">
            <button
              className={
                pending.kind === "suspend" ? "platform__button platform__button--danger" : "platform__button"
              }
              type="button"
              disabled={saving}
              onClick={() => void confirmAction()}
            >
              Confirm {pending.kind}
            </button>
            <button
              className="platform__button platform__button--ghost"
              type="button"
              disabled={saving}
              onClick={() => {
                setPending(null);
                setReason("");
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {!loading && items.length > 0 && (
        <div className="platform__table-wrap">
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
                    <div className="platform__muted">{gym.timezone}</div>
                  </td>
                  <td>{gym.live_active_members}</td>
                  <td>{operationalStatusLabel(gym.status)}</td>
                  <td>{ownerContact(gym.owner)}</td>
                  <td>
                    <div className="platform__actions">
                      <button
                        className="platform__button platform__button--ghost"
                        type="button"
                        onClick={() => {
                          setEditing(gym);
                          setPending(null);
                          setError(null);
                          setMessage(null);
                        }}
                      >
                        Edit
                      </button>
                      {gym.status === "suspended" ? (
                        <button
                          className="platform__button"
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
                          className="platform__button platform__button--danger"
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

      {meta && meta.total_pages > 1 && (
        <div className="platform__pager">
          <button
            className="platform__button platform__button--ghost"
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
            className="platform__button platform__button--ghost"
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
