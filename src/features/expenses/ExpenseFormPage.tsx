import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";

import { localDateInZone } from "../../lib/gymTime";
import { useAuth } from "../auth/useAuth";
import { usePermission } from "../auth/usePermission";
import { ApiClientError } from "../../services/apiClient";
import {
  listExpenseCategories,
  recordExpense,
  requestAttachmentUploadUrl,
  confirmAttachment,
} from "../../services/expenseService";
import type { ExpenseCategory, PaymentMethod } from "../../types/expenses";
import { EXPENSE_PAYMENT_METHODS } from "../../types/expenses";

import "./ExpensesPage.scss";

/** Matches the private bucket limit (5 MB). Server/bucket remain authoritative. */
const MAX_RECEIPT_BYTES = 5 * 1024 * 1024;

function contentTypeForFile(file: File): "image/jpeg" | "image/png" | "image/webp" | "application/pdf" | null {
  if (file.type === "image/jpeg" || file.type === "image/png" || file.type === "image/webp" || file.type === "application/pdf") {
    return file.type;
  }
  const name = file.name.toLowerCase();
  if (name.endsWith(".jpg") || name.endsWith(".jpeg")) return "image/jpeg";
  if (name.endsWith(".png")) return "image/png";
  if (name.endsWith(".webp")) return "image/webp";
  if (name.endsWith(".pdf")) return "application/pdf";
  return null;
}

export function ExpenseFormPage() {
  const { profile } = useAuth();
  const gymId = profile?.current_gym?.id;
  const canCreate = usePermission("expenses.create");
  const navigate = useNavigate();

  const [categories, setCategories] = useState<ExpenseCategory[]>([]);
  const [categoryId, setCategoryId] = useState("");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [expenseDate, setExpenseDate] = useState("");
  const [remarks, setRemarks] = useState("");
  const [receipt, setReceipt] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Once the expense row exists, a retry (e.g. after a failed receipt upload) must not
  // create a second expense.
  const createdExpenseId = useRef<string | null>(null);
  const today = localDateInZone(profile?.current_gym?.timezone ?? "Asia/Kolkata");

  function onReceiptChange(input: HTMLInputElement) {
    const file = input.files?.[0] ?? null;
    if (file && file.size > MAX_RECEIPT_BYTES) {
      input.value = "";
      setReceipt(null);
      setError("Receipt is larger than 5 MB. Choose a smaller file.");
      return;
    }
    if (file && !contentTypeForFile(file)) {
      input.value = "";
      setReceipt(null);
      setError("Receipt must be jpeg, png, webp, or pdf.");
      return;
    }
    setError(null);
    setReceipt(file);
  }

  useEffect(() => {
    if (!gymId || !canCreate) return;
    const controller = new AbortController();
    listExpenseCategories(gymId, controller.signal)
      .then((response) => {
        setCategories(response.data.items);
        if (response.data.items[0]) setCategoryId(response.data.items[0].id);
      })
      .catch((err: unknown) => {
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
  }, [gymId, canCreate]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!gymId || !canCreate) return;
    setBusy(true);
    setError(null);
    try {
      let expenseId = createdExpenseId.current;
      if (!expenseId) {
        const response = await recordExpense(gymId, {
          category_id: categoryId,
          title: title.trim(),
          amount: amount.trim(),
          method,
          expense_date: expenseDate,
          remarks: remarks.trim() || null,
          idempotency_key: crypto.randomUUID(),
        });
        expenseId = response.data.id;
        createdExpenseId.current = expenseId;
      }
      if (receipt) {
        const contentType = contentTypeForFile(receipt);
        if (!contentType) {
          throw new Error("Receipt must be jpeg, png, webp, or pdf.");
        }
        const upload = await requestAttachmentUploadUrl(gymId, {
          parent_type: "expense",
          parent_id: expenseId,
          filename: receipt.name,
          content_type: contentType,
        });
        const put = await fetch(upload.data.upload_url, {
          method: "PUT",
          headers: { "Content-Type": contentType },
          body: receipt,
        });
        if (!put.ok) {
          throw new Error(
            "Receipt upload failed. The expense is saved. Press Save to retry the receipt, or clear the file and press Save to continue without it.",
          );
        }
        await confirmAttachment(gymId, upload.data.id);
      }
      navigate(`/expenses/${expenseId}`);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to save expense.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (!gymId) {
    return (
      <section className="expenses">
        <h2>Add expense</h2>
        <p className="expenses__empty">No gym is selected.</p>
      </section>
    );
  }

  if (!canCreate) {
    return (
      <section className="expenses">
        <h2>Add expense</h2>
        <p className="expenses__empty">You do not have permission to create expenses.</p>
      </section>
    );
  }

  return (
    <section className="expenses">
      <p>
        <Link to="/expenses">← Expenses</Link>
      </p>
      <h2>Add expense</h2>
      <p className="expenses__hint">
        Tip: gym-use equipment is an expense. Items bought for resale belong under Products
        purchases.
      </p>
      {error && (
        <p className="expenses__error" role="alert">
          {error}
        </p>
      )}
      <form className="expenses__form" onSubmit={onSubmit}>
        <label className="expenses__field">
          <span>Category</span>
          <select
            required
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
          >
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.display_name}
              </option>
            ))}
          </select>
        </label>
        <label className="expenses__field">
          <span>Title</span>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={200}
          />
        </label>
        <label className="expenses__field">
          <span>Amount (₹)</span>
          <input
            required
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </label>
        <label className="expenses__field">
          <span>Expense date</span>
          <input
            required
            type="date"
            max={today}
            value={expenseDate}
            onChange={(e) => setExpenseDate(e.target.value)}
          />
        </label>
        <label className="expenses__field">
          <span>Payment method</span>
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value as PaymentMethod)}
          >
            {EXPENSE_PAYMENT_METHODS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
        <label className="expenses__field">
          <span>Remarks (optional)</span>
          <textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} rows={3} />
        </label>
        <label className="expenses__field">
          <span>Receipt (optional)</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.webp,.pdf"
            onChange={(e) => onReceiptChange(e.target)}
          />
        </label>
        <button className="button" type="submit" disabled={busy}>
          {busy ? "Saving…" : "Save expense"}
        </button>
      </form>
    </section>
  );
}
