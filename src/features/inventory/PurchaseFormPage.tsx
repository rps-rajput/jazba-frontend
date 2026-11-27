import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";

import { useAuth } from "../auth/useAuth";
import { usePermission } from "../auth/usePermission";
import { ApiClientError } from "../../services/apiClient";
import { listProducts, recordPurchase } from "../../services/inventoryService";
import type { PaymentMethod, Product } from "../../types/inventory";
import { INVENTORY_PAYMENT_METHODS } from "../../types/inventory";

import "./InventoryPage.scss";

export function PurchaseFormPage() {
  const { profile } = useAuth();
  const gymId = profile?.current_gym?.id;
  const canRecord = usePermission("purchases.record");
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [totalCost, setTotalCost] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [purchaseDate, setPurchaseDate] = useState("");
  const [remarks, setRemarks] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!gymId || !canRecord) return;
    const controller = new AbortController();
    listProducts(gymId, controller.signal)
      .then((response) => {
        setProducts(response.data.items);
        if (response.data.items[0]) setProductId(response.data.items[0].id);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(
          err instanceof ApiClientError
            ? err.message
            : err instanceof Error
              ? err.message
              : "Unable to load products.",
        );
      });
    return () => controller.abort();
  }, [gymId, canRecord]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!gymId || !canRecord) return;
    setBusy(true);
    setError(null);
    try {
      const response = await recordPurchase(gymId, {
        product_id: productId,
        quantity: Number(quantity),
        total_cost: totalCost.trim(),
        method,
        purchase_date: purchaseDate,
        remarks: remarks.trim() || null,
        idempotency_key: crypto.randomUUID(),
      });
      navigate(`/products/${response.data.product_id}`);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to record purchase.",
      );
    } finally {
      setBusy(false);
    }
  }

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
      <p>
        <Link to="/products">← Products</Link>
      </p>
      <h2>Record purchase</h2>
      <p className="inventory__intro">Bill total is authoritative for stock value.</p>
      {error && <p className="inventory__error" role="alert">{error}</p>}
      <form className="inventory__form" onSubmit={onSubmit}>
        <label className="inventory__field">
          <span>Product</span>
          <select required value={productId} onChange={(e) => setProductId(e.target.value)}>
            {products.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label className="inventory__field">
          <span>Quantity</span>
          <input
            required
            type="number"
            min={1}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
          />
        </label>
        <label className="inventory__field">
          <span>Bill total (₹)</span>
          <input
            required
            inputMode="decimal"
            value={totalCost}
            onChange={(e) => setTotalCost(e.target.value)}
          />
        </label>
        <label className="inventory__field">
          <span>Purchase date</span>
          <input
            required
            type="date"
            value={purchaseDate}
            onChange={(e) => setPurchaseDate(e.target.value)}
          />
        </label>
        <label className="inventory__field">
          <span>Method</span>
          <select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
            {INVENTORY_PAYMENT_METHODS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
        <label className="inventory__field">
          <span>Remarks</span>
          <textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} rows={2} />
        </label>
        <button className="button" type="submit" disabled={busy || products.length === 0}>
          {busy ? "Saving…" : "Save purchase"}
        </button>
      </form>
    </section>
  );
}
