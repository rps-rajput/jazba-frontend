import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import { useAuth } from "../auth/useAuth";
import { usePermission } from "../auth/usePermission";
import { ApiClientError } from "../../services/apiClient";
import { listProducts, recordStockAdjustment } from "../../services/inventoryService";
import type { Product, StockAdjustmentReason } from "../../types/inventory";
import { STOCK_ADJUSTMENT_REASONS } from "../../types/inventory";

import "./InventoryPage.scss";

export function StockAdjustFormPage() {
  const { profile } = useAuth();
  const gymId = profile?.current_gym?.id;
  const canAdjust = usePermission("stock.adjust");
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [productId, setProductId] = useState(searchParams.get("productId") ?? "");
  const [quantity, setQuantity] = useState("1");
  const [reasonCode, setReasonCode] = useState<StockAdjustmentReason>("damaged");
  const [remark, setRemark] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!gymId || !canAdjust) return;
    const controller = new AbortController();
    listProducts(gymId, controller.signal)
      .then((response) => {
        setProducts(response.data.items);
        const preferred =
          response.data.items.find((item) => item.id === productId) ??
          response.data.items[0];
        if (preferred) setProductId(preferred.id);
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
  }, [gymId, canAdjust]);

  const selected = products.find((item) => item.id === productId);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!gymId || !canAdjust) return;
    setBusy(true);
    setError(null);
    try {
      const response = await recordStockAdjustment(gymId, {
        product_id: productId,
        quantity: Number(quantity),
        reason_code: reasonCode,
        remark: remark.trim(),
        idempotency_key: crypto.randomUUID(),
      });
      navigate(`/products/${response.data.product_id}`);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to record stock adjustment.",
      );
    } finally {
      setBusy(false);
    }
  }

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
      <p>
        <Link to="/products">← Products</Link>
      </p>
      <h2>Decrease stock</h2>
      <p className="inventory__intro">
        Decreases only (damage, expiry, missing, count shortage). To restore units, cancel an
        earlier adjustment. New stock is a purchase.
      </p>
      {error && <p className="inventory__error" role="alert">{error}</p>}
      <form className="inventory__form" onSubmit={onSubmit}>
        <label className="inventory__field">
          <span>Product</span>
          <select required value={productId} onChange={(e) => setProductId(e.target.value)}>
            {products.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} (qty {item.quantity_on_hand})
              </option>
            ))}
          </select>
        </label>
        {selected && (
          <p className="inventory__muted">On hand: {selected.quantity_on_hand}</p>
        )}
        <label className="inventory__field">
          <span>Quantity to remove</span>
          <input
            required
            type="number"
            min={1}
            max={selected?.quantity_on_hand || undefined}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
          />
        </label>
        <label className="inventory__field">
          <span>Reason</span>
          <select
            value={reasonCode}
            onChange={(e) => setReasonCode(e.target.value as StockAdjustmentReason)}
          >
            {STOCK_ADJUSTMENT_REASONS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
        <label className="inventory__field">
          <span>Remark</span>
          <textarea
            required
            value={remark}
            onChange={(e) => setRemark(e.target.value)}
            rows={2}
          />
        </label>
        <button
          className="button"
          type="submit"
          disabled={busy || products.length === 0 || (selected?.quantity_on_hand ?? 0) < 1}
        >
          {busy ? "Saving…" : "Record adjustment"}
        </button>
      </form>
    </section>
  );
}
