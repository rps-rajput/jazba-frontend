import { Link, useNavigate } from "react-router-dom";

import { useAuth } from "../auth/useAuth";
import { usePermission } from "../auth/usePermission";
import { ProductForm } from "./ProductForm";

import "./InventoryPage.scss";

export function ProductFormPage() {
  const { profile } = useAuth();
  const gymId = profile?.current_gym?.id;
  const canManage = usePermission("products.manage");
  const navigate = useNavigate();

  if (!gymId || !canManage) {
    return (
      <section className="inventory">
        <h2>Add product</h2>
        <p className="inventory__empty">You cannot manage products.</p>
      </section>
    );
  }

  return (
    <section className="inventory">
      <Link className="inventory__back" to="/products">
        <span aria-hidden="true">←</span> Back to products
      </Link>
      <h2>Add product</h2>
      <p className="inventory__intro">Create a resale product. Stock quantity starts at zero.</p>
      <ProductForm
        gymId={gymId}
        onCancel={() => navigate("/products")}
        onSaved={(product) => navigate(`/products/${product.id}`)}
      />
    </section>
  );
}
