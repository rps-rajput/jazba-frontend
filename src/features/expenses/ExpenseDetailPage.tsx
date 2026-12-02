import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { Modal } from "../../components/Modal";
import { useAuth } from "../auth/useAuth";
import { usePermission } from "../auth/usePermission";
import { ApiClientError } from "../../services/apiClient";
import {
  correctExpense,
  getAttachmentDownloadUrl,
  getExpense,
  listExpenseCategories,
  voidExpense,
} from "../../services/expenseService";
import type { Expense, ExpenseCategory, PaymentMethod } from "../../types/expenses";
import { EXPENSE_PAYMENT_METHODS } from "../../types/expenses";

import "./ExpensesPage.scss";

export function ExpenseDetailPage() {
  const { expenseId = "" } = useParams();
  const { profile } = useAuth();
  const gymId = profile?.current_gym?.id;
  const canCorrect = usePermission("expenses.correct");
  const canVoid = usePermission("expenses.void");
  const navigate = useNavigate();

  const [expense, setExpense] = useState<Expense | null>(null);
  const [categories, setCategories] = useState<ExpenseCategory[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<"view" | "correct" | "void">("view");
  const [busy, setBusy] = useState(false);

  const [categoryId, setCategoryId] = useState("");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [expenseDate, setExpenseDate] = useState("");
  const [remarks, setRemarks] = useState("");
  const [reason, setReason] = useState("");

  function load(signal?: AbortSignal) {
    if (!gymId || !expenseId) return Promise.resolve();
    return Promise.all([
      getExpense(gymId, expenseId, signal),
      listExpenseCategories(gymId, signal),
    ]).then(([expenseResponse, cats]) => {
      const data = expenseResponse.data;
      setExpense(data);
      setCategories(cats.data.items);
      setCategoryId(data.category_id);
      setTitle(data.title);
      setAmount(data.amount);
      setMethod((data.method as PaymentMethod) || "cash");
      setExpenseDate(data.expense_date);
      setRemarks(data.remarks ?? "");
    });
  }

  useEffect(() => {
    if (!gymId || !expenseId) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    load(controller.signal)
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(
          err instanceof ApiClientError
            ? err.message
            : err instanceof Error
              ? err.message
              : "Unable to load expense.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [gymId, expenseId]);

  async function onCorrect(event: FormEvent) {
    event.preventDefault();
    if (!gymId || !expenseId) return;
    setBusy(true);
    setError(null);
    try {
      const response = await correctExpense(gymId, expenseId, {
        category_id: categoryId,
        title: title.trim(),
        amount: amount.trim(),
        method,
        expense_date: expenseDate,
        remarks: remarks.trim() || null,
        reason: reason.trim(),
        idempotency_key: crypto.randomUUID(),
      });
      setMode("view");
      setReason("");
      navigate(`/expenses/${response.data.id}`);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to correct expense.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function onVoid(event: FormEvent) {
    event.preventDefault();
    if (!gymId || !expenseId) return;
    setBusy(true);
    setError(null);
    try {
      await voidExpense(gymId, expenseId, {
        reason: reason.trim(),
        idempotency_key: crypto.randomUUID(),
      });
      await load();
      setMode("view");
      setReason("");
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to void expense.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function openReceipt(attachmentId: string) {
    if (!gymId) return;
    try {
      const response = await getAttachmentDownloadUrl(gymId, attachmentId);
      window.open(response.data.download_url, "_blank", "noopener,noreferrer");
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to open receipt.",
      );
    }
  }

  if (!gymId) {
    return (
      <section className="expenses">
        <h2>Expense</h2>
        <p className="expenses__empty">No gym is selected.</p>
      </section>
    );
  }

  if (loading) {
    return (
      <section className="expenses">
        <p className="expenses__muted">Loading…</p>
      </section>
    );
  }

  if (!expense) {
    return (
      <section className="expenses">
        <p className="expenses__error" role="alert">
          {error ?? "Expense not found."}
        </p>
        <Link className="expenses__back" to="/expenses">
          <span aria-hidden="true">←</span> Back to expenses
        </Link>
      </section>
    );
  }

  const isRecorded = expense.status === "recorded";

  return (
    <section className="expenses">
      <Link className="expenses__back" to="/expenses">
        <span aria-hidden="true">←</span> Back to expenses
      </Link>
      <div className="expenses__toolbar">
        <div>
          <h2>{expense.title}</h2>
          <span
            className={`expenses__status${expense.status === "voided" ? " is-voided" : ""}`}
          >
            {expense.status}
          </span>
        </div>
        {isRecorded && (
          <div className="expenses__actions">
            {canCorrect && (
              <button
                type="button"
                className="button button--sm"
                onClick={() => {
                  setError(null);
                  setReason("");
                  setMode("correct");
                }}
              >
                Correct
              </button>
            )}
            {canVoid && (
              <button
                type="button"
                className="button button--ghost button--sm"
                onClick={() => {
                  setError(null);
                  setReason("");
                  setMode("void");
                }}
              >
                Void
              </button>
            )}
          </div>
        )}
      </div>
      {error && (
        <p className="expenses__error" role="alert">
          {error}
        </p>
      )}

      <dl className="expenses__detail">
        <div>
          <dt>Date</dt>
          <dd>{expense.expense_date}</dd>
        </div>
        <div>
          <dt>Category</dt>
          <dd>{expense.category?.display_name ?? "—"}</dd>
        </div>
        <div>
          <dt>Amount</dt>
          <dd className="expenses__amount">₹{expense.amount}</dd>
        </div>
        <div>
          <dt>Method</dt>
          <dd>{expense.method}</dd>
        </div>
        <div>
          <dt>Remarks</dt>
          <dd>{expense.remarks || "—"}</dd>
        </div>
        {expense.void_reason && (
          <div>
            <dt>Void reason</dt>
            <dd>{expense.void_reason}</dd>
          </div>
        )}
        {expense.replaces_expense_id && (
          <div>
            <dt>Replaces</dt>
            <dd>
              <Link className="expenses__link" to={`/expenses/${expense.replaces_expense_id}`}>
                {expense.replaces_expense_id}
              </Link>
            </dd>
          </div>
        )}
      </dl>

      {expense.attachments && expense.attachments.length > 0 && (
        <div>
          <h3>Receipts</h3>
          <ul className="expenses__receipts">
            {expense.attachments.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className="button button--ghost button--sm"
                  onClick={() => openReceipt(item.id)}
                >
                  {item.original_filename} ({item.status})
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {mode === "correct" && (
        <Modal
          title="Correct expense"
          size="lg"
          onClose={() => {
            setMode("view");
            setReason("");
          }}
        >
          <form className="expenses__form expenses__form--modal" onSubmit={onCorrect}>
            <p className="expenses__hint">Voids this row and creates a replacement in one step.</p>
            <label className="expenses__field">
              <span>Category</span>
              <select required value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.display_name}
                  </option>
                ))}
              </select>
            </label>
            <label className="expenses__field">
              <span>Title</span>
              <input required value={title} onChange={(e) => setTitle(e.target.value)} />
            </label>
            <div className="expenses__form-row">
              <label className="expenses__field">
                <span>Amount</span>
                <input required value={amount} onChange={(e) => setAmount(e.target.value)} />
              </label>
              <label className="expenses__field">
                <span>Date</span>
                <input
                  required
                  type="date"
                  value={expenseDate}
                  onChange={(e) => setExpenseDate(e.target.value)}
                />
              </label>
            </div>
            <label className="expenses__field">
              <span>Method</span>
              <select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
                {EXPENSE_PAYMENT_METHODS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <label className="expenses__field">
              <span>Remarks</span>
              <textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} rows={2} />
            </label>
            <label className="expenses__field">
              <span>Reason</span>
              <input required value={reason} onChange={(e) => setReason(e.target.value)} />
            </label>
            <div className="expenses__actions expenses__actions--end">
              <button
                type="button"
                className="button button--secondary"
                onClick={() => {
                  setMode("view");
                  setReason("");
                }}
              >
                Cancel
              </button>
              <button className="button" type="submit" disabled={busy}>
                {busy ? "Saving…" : "Save correction"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {mode === "void" && (
        <Modal
          title="Void expense"
          size="sm"
          onClose={() => {
            setMode("view");
            setReason("");
          }}
        >
          <form className="expenses__form expenses__form--modal" onSubmit={onVoid}>
            <label className="expenses__field">
              <span>Reason</span>
              <input required value={reason} onChange={(e) => setReason(e.target.value)} />
            </label>
            <div className="expenses__actions expenses__actions--end">
              <button
                type="button"
                className="button button--secondary"
                onClick={() => {
                  setMode("view");
                  setReason("");
                }}
              >
                Cancel
              </button>
              <button className="button button--danger" type="submit" disabled={busy}>
                {busy ? "Voiding…" : "Confirm void"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </section>
  );
}
