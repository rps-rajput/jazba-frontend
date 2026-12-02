import { Link, useNavigate } from "react-router-dom";

import { useAuth } from "../auth/useAuth";
import { usePermission } from "../auth/usePermission";
import { ExpenseForm } from "./ExpenseForm";

import "./ExpensesPage.scss";

export function ExpenseFormPage() {
  const { profile } = useAuth();
  const gymId = profile?.current_gym?.id;
  const timezone = profile?.current_gym?.timezone ?? "Asia/Kolkata";
  const canCreate = usePermission("expenses.create");
  const navigate = useNavigate();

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
      <Link className="expenses__back" to="/expenses">
        <span aria-hidden="true">←</span> Back to expenses
      </Link>
      <h2>Add expense</h2>
      <p className="expenses__intro">
        Tip: gym-use equipment is an expense. Items bought for resale belong under Products
        purchases.
      </p>
      <ExpenseForm
        gymId={gymId}
        timezone={timezone}
        hideHint
        onCancel={() => navigate("/expenses")}
        onSaved={(expense) => navigate(`/expenses/${expense.id}`)}
      />
    </section>
  );
}
