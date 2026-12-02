import { Link, useNavigate } from "react-router-dom";

import { useAuth } from "../auth/useAuth";
import { usePermission } from "../auth/usePermission";
import { PurchaseForm } from "./PurchaseForm";

import "./InventoryPage.scss";

export function PurchaseFormPage() {
  const { profile } = useAuth();
  const gymId = profile?.current_gym?.id;
  const canRecord = usePermission("purchases.record");
  const navigate = useNavigate();

  if (!gymId || !canRecord) {
    return (
      <section className="inventory">
        <h2>Record purchase</h2>
        <p className="inventory__empty">You cannot record purchases.</p>
      </section>
    );
  }

  return (
    <section className="inventory">
      <Link className="inventory__back" to="/products">
        <span aria-hidden="true">←</span> Back to products
      </Link>
      <h2>Record purchase</h2>
      <PurchaseForm
        gymId={gymId}
        onCancel={() => navigate("/products")}
        onSaved={(productId) => navigate(`/products/${productId}`)}
      />
    </section>
  );
}
