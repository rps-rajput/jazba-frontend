import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import { useAuth } from "../auth/useAuth";
import { usePermission } from "../auth/usePermission";
import { ApiClientError } from "../../services/apiClient";
import { listProducts, recordSale } from "../../services/inventoryService";
import type { PaymentMethod, Product } from "../../types/inventory";
import { INVENTORY_PAYMENT_METHODS } from "../../types/inventory";

import "./InventoryPage.scss";

export function SaleFormPage() {
  const { profile } = useAuth();
  const gymId = profile?.current_gym?.id;
  const canRecord = usePermission("sales.record");
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [productId, setProductId] = useState(searchParams.get("productId") ?? "");
  const [quantity, setQuantity] = useState("1");
  const [unitPrice, setUnitPrice] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [saleDate, setSaleDate] = useState("");
  const [remarks, setRemarks] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!gymId || !canRecord) return;
    const controller = new AbortController();
    listProducts(gymId, controller.signal)
      .then((response) => {
        setProducts(response.data.items);
        const preferred =
          response.data.items.find((item) => item.id === productId) ??
          response.data.items[0];
        if (preferred) {
          setProductId(preferred.id);
          setUnitPrice(preferred.selling_price);
        }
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

  function onProductChange(nextId: string) {
    setProductId(nextId);
    const selected = products.find((item) => item.id === nextId);
    if (selected) setUnitPrice(selected.selling_price);
  }

  const selected = products.find((item) => item.id === productId);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!gymId || !canRecord) return;
    setBusy(true);
    setError(null);
    try {
      const response = await recordSale(gymId, {
        product_id: productId,
        quantity: Number(quantity),
        unit_price: unitPrice.trim(),
        method,
        sale_date: saleDate,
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
            : "Unable to record sale.",
      );
    } finally {
      setBusy(false);
    }
  }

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
      <p>
        <Link to="/products">← Products</Link>
      </p>
      <h2>Record sale</h2>
      <p className="inventory__intro">Fully paid only. Stock must be available.</p>
      {error && <p className="inventory__error" role="alert">{error}</p>}
      <form className="inventory__form" onSubmit={onSubmit}>
        <label className="inventory__field">
          <span>Product</span>
          <select required value={productId} onChange={(e) => onProductChange(e.target.value)}>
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
          <span>Quantity</span>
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
          <span>Unit price (₹)</span>
          <input
            required
            inputMode="decimal"
            value={unitPrice}
            onChange={(e) => setUnitPrice(e.target.value)}
          />
        </label>
        <label className="inventory__field">
          <span>Sale date</span>
          <input
            required
            type="date"
            value={saleDate}
            onChange={(e) => setSaleDate(e.target.value)}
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
        <button
          className="button"
          type="submit"
          disabled={busy || products.length === 0 || (selected?.quantity_on_hand ?? 0) < 1}
        >
          {busy ? "Saving…" : "Save sale"}
        </button>
      </form>
    </section>
  );
}
