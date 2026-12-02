import { useState, type FormEvent } from "react";

import { ApiClientError } from "../../services/apiClient";
import { createProduct } from "../../services/inventoryService";
import type { Product } from "../../types/inventory";

type Props = {
  gymId: string;
  onCancel: () => void;
  onSaved: (product: Product) => void;
};

export function ProductForm({ gymId, onCancel, onSaved }: Props) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [sellingPrice, setSellingPrice] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const response = await createProduct(gymId, {
        name: name.trim(),
        description: description.trim() || null,
        selling_price: sellingPrice.trim(),
      });
      onSaved(response.data);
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

  return (
    <form className="inventory__form inventory__form--modal" onSubmit={onSubmit}>
      <p className="inventory__hint">Create a resale product. Stock quantity starts at zero.</p>
      {error && (
        <p className="inventory__error" role="alert">
          {error}
        </p>
      )}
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
      <div className="inventory__actions inventory__actions--end">
        <button
          className="button button--secondary"
          type="button"
          disabled={busy}
          onClick={onCancel}
        >
          Cancel
        </button>
        <button className="button" type="submit" disabled={busy}>
          {busy ? "Saving…" : "Save product"}
        </button>
      </div>
    </form>
  );
}
