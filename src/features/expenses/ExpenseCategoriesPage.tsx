import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";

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

  async function onRename(category: ExpenseCategory) {
    if (!gymId) return;
    const next = window.prompt("New display name", category.display_name);
    if (next === null) return;
    if (!next.trim()) {
      setError("Display name is required.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await renameExpenseCategory(gymId, category.id, next.trim());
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
      <p>
        <Link to="/expenses">← Expenses</Link>
      </p>
      <h2>Expense categories</h2>
      <p className="expenses__intro">Add or rename categories. Deletion is not allowed.</p>
      {error && <p className="expenses__error" role="alert">{error}</p>}
      <form className="expenses__form" onSubmit={onCreate}>
        <label className="expenses__field">
          <span>New category</span>
          <input required value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <button className="button" type="submit" disabled={busy}>
          Add category
        </button>
      </form>
      <table className="expenses__table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Type</th>
            <th />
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
                  className="button button--ghost"
                  disabled={busy}
                  onClick={() => onRename(item)}
                >
                  Rename
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
