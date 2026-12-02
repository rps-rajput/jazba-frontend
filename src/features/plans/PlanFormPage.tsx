import { Link, useNavigate, useParams } from "react-router-dom";

import { useAuth } from "../auth/useAuth";
import { PlanForm } from "./PlanForm";

import "./PlansPage.scss";

export function PlanFormPage() {
  const { planId } = useParams<{ planId: string }>();
  const isEdit = Boolean(planId);
  const navigate = useNavigate();
  const { profile } = useAuth();
  const gymId = profile?.current_gym?.id;
  const isOwner = profile?.current_gym?.role === "GYM_OWNER";

  if (!gymId) {
    return (
      <section className="plans">
        <h2>{isEdit ? "Edit plan" : "New plan"}</h2>
        <p className="plans__empty">No gym is selected.</p>
      </section>
    );
  }

  if (!isOwner) {
    return (
      <section className="plans">
        <h2>{isEdit ? "Edit plan" : "New plan"}</h2>
        <p className="plans__error">Only gym owners can create or edit plans.</p>
        <Link className="plans__back" to="/plans">
          <span aria-hidden="true">←</span> Back to plans
        </Link>
      </section>
    );
  }

  return (
    <section className="plans">
      <Link className="plans__back" to="/plans">
        <span aria-hidden="true">←</span> Back to plans
      </Link>
      <h2>{isEdit ? "Edit plan" : "New plan"}</h2>
      <p className="plans__intro">
        Use a preset for common durations, or enter a custom day/month length. Price is stored in
        INR.
      </p>
      <PlanForm
        gymId={gymId}
        planId={planId}
        hideHint
        onCancel={() => navigate("/plans")}
        onSaved={() => navigate("/plans", { replace: true })}
      />
    </section>
  );
}
