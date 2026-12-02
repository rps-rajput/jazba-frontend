import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";

import { Modal } from "../../components/Modal";
import { useAuth } from "../auth/useAuth";
import { usePermission } from "../auth/usePermission";
import { ApiClientError } from "../../services/apiClient";
import {
  createExpenseCategory,
  listExpenseCategories,
  renameExpenseCategory,
} from "../../services/expenseService";
import type { ExpenseCategory } from "../../types/expenses";

import "./ExpensesPage.scss";

export function ExpenseCategoriesPage() {
  const { profile } = useAuth();
  const gymId = profile?.current_gym?.id;
  const canManage = usePermission("expenses.categories.manage");
  const [items, setItems] = useState<ExpenseCategory[]>([]);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [renaming, setRenaming] = useState<ExpenseCategory | null>(null);
  const [renameValue, setRenameValue] = useState("");

  function load(signal?: AbortSignal) {
    if (!gymId) return Promise.resolve();
    return listExpenseCategories(gymId, signal).then((response) =>
      setItems(response.data.items),
    );
  }

  useEffect(() => {
    if (!gymId || !canManage) return;
    const controller = new AbortController();
    setError(null);
    load(controller.signal).catch((err: unknown) => {
      if (controller.signal.aborted) return;
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to load categories.",
      );
    });
    return () => controller.abort();
  }, [gymId, canManage]);

  async function onCreate(event: FormEvent) {
    event.preventDefault();
    if (!gymId) return;
    setBusy(true);
    setError(null);
    try {
      await createExpenseCategory(gymId, name.trim());
      setName("");
      setShowAdd(false);
      await load();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to add category.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function onRename(event: FormEvent) {
    event.preventDefault();
    if (!gymId || !renaming) return;
    if (!renameValue.trim()) {
      setError("Display name is required.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await renameExpenseCategory(gymId, renaming.id, renameValue.trim());
      setRenaming(null);
      setRenameValue("");
      await load();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to rename category.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (!gymId) {
    return (
      <section className="expenses">
        <h2>Categories</h2>
        <p className="expenses__empty">No gym is selected.</p>
      </section>
    );
  }

  if (!canManage) {
    return (
      <section className="expenses">
        <h2>Categories</h2>
        <p className="expenses__empty">You do not have permission to manage categories.</p>
      </section>
    );
  }

  return (
    <section className="expenses">
      <Link className="expenses__back" to="/expenses">
        <span aria-hidden="true">←</span> Back to expenses
      </Link>
      <div className="expenses__toolbar">
        <div>
          <h2>Expense categories</h2>
          <p className="expenses__intro">Add or rename categories. Deletion is not allowed.</p>
        </div>
        <button type="button" className="button" onClick={() => setShowAdd(true)}>
          Add category
        </button>
      </div>
      {error && (
        <p className="expenses__error" role="alert">
          {error}
        </p>
      )}
      <div className="expenses__table-wrap">
        <table className="expenses__table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Type</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td>{item.display_name}</td>
                <td>{item.is_default ? "Default" : "Custom"}</td>
                <td>
                  <button
                    type="button"
                    className="button button--ghost button--sm"
                    disabled={busy}
                    onClick={() => {
                      setError(null);
                      setRenaming(item);
                      setRenameValue(item.display_name);
                    }}
                  >
                    Rename
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showAdd && (
        <Modal title="Add category" size="sm" onClose={() => setShowAdd(false)}>
          <form className="expenses__form expenses__form--modal" onSubmit={onCreate}>
            <label className="expenses__field">
              <span>Category name</span>
              <input required value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <div className="expenses__actions expenses__actions--end">
              <button
                type="button"
                className="button button--secondary"
                onClick={() => setShowAdd(false)}
              >
                Cancel
              </button>
              <button className="button" type="submit" disabled={busy}>
                {busy ? "Saving…" : "Add category"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {renaming && (
        <Modal
          title={`Rename ${renaming.display_name}`}
          size="sm"
          onClose={() => {
            setRenaming(null);
            setRenameValue("");
          }}
        >
          <form className="expenses__form expenses__form--modal" onSubmit={onRename}>
            <label className="expenses__field">
              <span>Display name</span>
              <input
                required
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
              />
            </label>
            <div className="expenses__actions expenses__actions--end">
              <button
                type="button"
                className="button button--secondary"
                onClick={() => {
                  setRenaming(null);
                  setRenameValue("");
                }}
              >
                Cancel
              </button>
              <button className="button" type="submit" disabled={busy}>
                {busy ? "Saving…" : "Save name"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </section>
  );
}
