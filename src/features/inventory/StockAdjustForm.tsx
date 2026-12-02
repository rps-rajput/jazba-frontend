import { useEffect, useState, type FormEvent } from "react";

import { ApiClientError } from "../../services/apiClient";
import { listProducts, recordStockAdjustment } from "../../services/inventoryService";
import type { Product, StockAdjustmentReason } from "../../types/inventory";
import { STOCK_ADJUSTMENT_REASONS } from "../../types/inventory";

type Props = {
  gymId: string;
  initialProductId?: string;
  onCancel: () => void;
  onSaved: (productId: string) => void;
};

export function StockAdjustForm({ gymId, initialProductId, onCancel, onSaved }: Props) {
  const [products, setProducts] = useState<Product[]>([]);
  const [productId, setProductId] = useState(initialProductId ?? "");
  const [quantity, setQuantity] = useState("1");
  const [reasonCode, setReasonCode] = useState<StockAdjustmentReason>("damaged");
  const [remark, setRemark] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    listProducts(gymId, controller.signal)
      .then((response) => {
        setProducts(response.data.items);
        const preferred =
          response.data.items.find((item) => item.id === initialProductId) ??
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
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [gymId, initialProductId]);

  const selected = products.find((item) => item.id === productId);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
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
      onSaved(response.data.product_id);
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

  return (
    <form className="inventory__form inventory__form--modal" onSubmit={onSubmit}>
      <p className="inventory__hint">
        Decreases only (damage, expiry, missing, count shortage). To restore units, cancel an earlier
        adjustment. New stock is a purchase.
      </p>
      {error && (
        <p className="inventory__error" role="alert">
          {error}
        </p>
      )}
      {loading ? (
        <p className="inventory__muted">Loading products…</p>
      ) : (
        <>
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
          {selected && <p className="inventory__muted">On hand: {selected.quantity_on_hand}</p>}
          <div className="inventory__form-row">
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
          </div>
          <label className="inventory__field">
            <span>Remark</span>
            <textarea required value={remark} onChange={(e) => setRemark(e.target.value)} rows={2} />
          </label>
        </>
      )}
      <div className="inventory__actions inventory__actions--end">
        <button
          className="button button--secondary"
          type="button"
          disabled={busy}
          onClick={onCancel}
        >
          Cancel
        </button>
        <button
          className="button"
          type="submit"
          disabled={
            busy || loading || products.length === 0 || (selected?.quantity_on_hand ?? 0) < 1
          }
        >
          {busy ? "Saving…" : "Record adjustment"}
        </button>
      </div>
    </form>
  );
}
