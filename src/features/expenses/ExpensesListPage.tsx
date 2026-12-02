import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { Modal } from "../../components/Modal";
import { useAuth } from "../auth/useAuth";
import { useModuleEnabled, usePermission } from "../auth/usePermission";
import { ApiClientError } from "../../services/apiClient";
import { useIsPhone } from "../../lib/useIsPhone";
import { listExpenseCategories, listExpenses } from "../../services/expenseService";
import type { Expense, ExpenseCategory } from "../../types/expenses";
import { ExpenseForm } from "./ExpenseForm";

import "./ExpensesPage.scss";

export function ExpensesListPage() {
  const { profile } = useAuth();
  const gymId = profile?.current_gym?.id;
  const timezone = profile?.current_gym?.timezone ?? "Asia/Kolkata";
  const canView = usePermission("expenses.view");
  const canCreate = usePermission("expenses.create");
  const canManageCategories = usePermission("expenses.categories.manage");
  const moduleOn = useModuleEnabled("expenses");
  const navigate = useNavigate();
  const isPhone = useIsPhone();

  const [items, setItems] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<ExpenseCategory[]>([]);
  const [total, setTotal] = useState("0.00");
  const [categoryId, setCategoryId] = useState("");
  const [status, setStatus] = useState("recorded");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(Boolean(gymId));
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    if (!gymId || !canView || !moduleOn) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    Promise.all([
      listExpenseCategories(gymId, controller.signal),
      listExpenses(
        gymId,
        {
          categoryId: categoryId || undefined,
          status: status || undefined,
          from: from || undefined,
          to: to || undefined,
          pageSize: 50,
        },
        controller.signal,
      ),
    ])
      .then(([cats, expenses]) => {
        setCategories(cats.data.items);
        setItems(expenses.data.items);
        setTotal(expenses.data.totals.operating_total);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(
          err instanceof ApiClientError
            ? err.message
            : err instanceof Error
              ? err.message
              : "Unable to load expenses.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [gymId, canView, moduleOn, categoryId, status, from, to, reloadToken]);

  if (!gymId) {
    return (
      <section className="expenses">
        <h2>Expenses</h2>
        <p className="expenses__empty">No gym is selected.</p>
      </section>
    );
  }

  if (!moduleOn || !canView) {
    return (
      <section className="expenses">
        <h2>Expenses</h2>
        <p className="expenses__empty">You do not have access to expenses.</p>
      </section>
    );
  }

  return (
    <section className="expenses">
      <div className="expenses__toolbar">
        <div>
          <h2>Expenses</h2>
          <p className="expenses__intro">
            Operating cash expenses only. Equipment for gym use belongs here; resale stock belongs
            under Products.
          </p>
        </div>
        <div className="expenses__actions">
          {canManageCategories && (
            <Link className="button button--ghost" to="/expenses/categories">
              Categories
            </Link>
          )}
          {canCreate && (
            <button type="button" className="button" onClick={() => setShowCreate(true)}>
              Add expense
            </button>
          )}
        </div>
      </div>

      <div className="expenses__filters">
        <label className="expenses__field">
          <span>Category</span>
          <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            <option value="">All</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.display_name}
              </option>
            ))}
          </select>
        </label>
        <label className="expenses__field">
          <span>Status</span>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All</option>
            <option value="recorded">Recorded</option>
            <option value="voided">Voided</option>
          </select>
        </label>
        <label className="expenses__field">
          <span>From</span>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label className="expenses__field">
          <span>To</span>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
      </div>

      {error && (
        <p className="expenses__error" role="alert">
          {error}
        </p>
      )}
      <p className="expenses__total">Operating total (non-voided): ₹{total}</p>
      {loading ? (
        <p className="expenses__muted">Loading…</p>
      ) : items.length === 0 ? (
        <p className="expenses__empty">No expenses match these filters.</p>
      ) : (
        <>
        {isPhone && (
        <ul className="jazba-cards expenses__cards">
          {items.map((item) => (
            <li key={item.id} className="jazba-card">
              <div className="jazba-card__title">
                <Link className="expenses__link" to={`/expenses/${item.id}`}>
                  {item.title}
                </Link>
                <span
                  className={`expenses__status${item.status === "voided" ? " is-voided" : ""}`}
                >
                  {item.status}
                </span>
              </div>
              <div className="jazba-card__meta">{item.expense_date}</div>
              <dl>
                <div className="jazba-card__row">
                  <dt>Category</dt>
                  <dd>{item.category?.display_name ?? "—"}</dd>
                </div>
                <div className="jazba-card__row">
                  <dt>Amount</dt>
                  <dd className="expenses__amount">₹{item.amount}</dd>
                </div>
                <div className="jazba-card__row">
                  <dt>Method</dt>
                  <dd>{item.method}</dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
        )}
        {!isPhone && (
        <div className="expenses__table-wrap jazba-desktop-table">
          <table className="expenses__table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Title</th>
                <th>Category</th>
                <th>Amount</th>
                <th>Method</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>{item.expense_date}</td>
                  <td>
                    <Link className="expenses__link" to={`/expenses/${item.id}`}>
                      {item.title}
                    </Link>
                  </td>
                  <td>{item.category?.display_name ?? "—"}</td>
                  <td className="expenses__amount">₹{item.amount}</td>
                  <td>{item.method}</td>
                  <td>
                    <span
                      className={`expenses__status${item.status === "voided" ? " is-voided" : ""}`}
                    >
                      {item.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        )}
        </>
      )}

      {showCreate && canCreate && (
        <Modal title="Add expense" size="lg" onClose={() => setShowCreate(false)}>
          <ExpenseForm
            gymId={gymId}
            timezone={timezone}
            onCancel={() => setShowCreate(false)}
            onSaved={(expense) => {
              setShowCreate(false);
              if (expense.id) {
                navigate(`/expenses/${expense.id}`);
              } else {
                setReloadToken((value) => value + 1);
              }
            }}
          />
        </Modal>
      )}
    </section>
  );
}
