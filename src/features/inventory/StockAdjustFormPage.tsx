import { Link, useNavigate, useSearchParams } from "react-router-dom";

import { useAuth } from "../auth/useAuth";
import { usePermission } from "../auth/usePermission";
import { StockAdjustForm } from "./StockAdjustForm";

import "./InventoryPage.scss";

export function StockAdjustFormPage() {
  const { profile } = useAuth();
  const gymId = profile?.current_gym?.id;
  const canAdjust = usePermission("stock.adjust");
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialProductId = searchParams.get("productId") ?? undefined;

  if (!gymId || !canAdjust) {
    return (
      <section className="inventory">
        <h2>Stock adjustment</h2>
        <p className="inventory__empty">You cannot adjust stock.</p>
      </section>
    );
  }

  return (
    <section className="inventory">
      <Link className="inventory__back" to="/products">
        <span aria-hidden="true">←</span> Back to products
      </Link>
      <h2>Decrease stock</h2>
      <StockAdjustForm
        gymId={gymId}
        initialProductId={initialProductId}
        onCancel={() => navigate("/products")}
        onSaved={(productId) => navigate(`/products/${productId}`)}
      />
    </section>
  );
}
