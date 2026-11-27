import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";

import { useAuth } from "../auth/useAuth";
import { usePermission } from "../auth/usePermission";
import { ApiClientError } from "../../services/apiClient";
import { createProduct } from "../../services/inventoryService";

import "./InventoryPage.scss";

export function ProductFormPage() {
  const { profile } = useAuth();
  const gymId = profile?.current_gym?.id;
  const canManage = usePermission("products.manage");
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [sellingPrice, setSellingPrice] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!gymId || !canManage) return;
    setBusy(true);
    setError(null);
    try {
      const response = await createProduct(gymId, {
        name: name.trim(),
        description: description.trim() || null,
        selling_price: sellingPrice.trim(),
      });
      navigate(`/products/${response.data.id}`);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to create product.",
      );
    } finally {
      setBusy(false);
    }
  }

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
      <p>
        <Link to="/products">← Products</Link>
      </p>
      <h2>Add product</h2>
      {error && <p className="inventory__error" role="alert">{error}</p>}
      <form className="inventory__form" onSubmit={onSubmit}>
        <label className="inventory__field">
          <span>Name</span>
          <input required value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="inventory__field">
          <span>Selling price (₹)</span>
          <input
            required
            inputMode="decimal"
            value={sellingPrice}
            onChange={(e) => setSellingPrice(e.target.value)}
          />
        </label>
        <label className="inventory__field">
          <span>Description</span>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
        </label>
        <button className="button" type="submit" disabled={busy}>
          {busy ? "Saving…" : "Save product"}
        </button>
      </form>
    </section>
  );
}
