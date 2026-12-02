import { Link, useNavigate, useSearchParams } from "react-router-dom";

import { useAuth } from "../auth/useAuth";
import { usePermission } from "../auth/usePermission";
import { SaleForm } from "./SaleForm";

import "./InventoryPage.scss";

export function SaleFormPage() {
  const { profile } = useAuth();
  const gymId = profile?.current_gym?.id;
  const canRecord = usePermission("sales.record");
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialProductId = searchParams.get("productId") ?? undefined;

  if (!gymId || !canRecord) {
    return (
      <section className="inventory">
        <h2>Record sale</h2>
        <p className="inventory__empty">You cannot record sales.</p>
      </section>
    );
  }

  return (
    <section className="inventory">
      <Link className="inventory__back" to="/products">
        <span aria-hidden="true">←</span> Back to products
      </Link>
      <h2>Record sale</h2>
      <SaleForm
        gymId={gymId}
        initialProductId={initialProductId}
        onCancel={() => navigate("/products")}
        onSaved={(productId) => navigate(`/products/${productId}`)}
      />
    </section>
  );
}
