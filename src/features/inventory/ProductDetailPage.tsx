import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";

import { Modal } from "../../components/Modal";
import { useAuth } from "../auth/useAuth";
import { usePermission } from "../auth/usePermission";
import { ApiClientError } from "../../services/apiClient";
import {
  cancelStockAdjustment,
  getProduct,
  listPurchases,
  listSales,
  listStockAdjustments,
  listProducts,
  reassignPurchase,
  voidPurchase,
  voidSale,
} from "../../services/inventoryService";
import type {
  Product,
  ProductPurchase,
  ProductSale,
  StockAdjustment,
} from "../../types/inventory";
import { SaleForm } from "./SaleForm";
import { StockAdjustForm } from "./StockAdjustForm";

import "./InventoryPage.scss";

function statusClass(status: string) {
  const normalized = status.toLowerCase();
  if (normalized === "voided" || normalized === "cancelled") {
    return `inventory__status inventory__status--${normalized}`;
  }
  return "inventory__status";
}

export function ProductDetailPage() {
  const { productId = "" } = useParams();
  const { profile } = useAuth();
  const gymId = profile?.current_gym?.id;
  const canCorrect = usePermission("purchases.correct");
  const canVoidSale = usePermission("sales.void");
  const canCancelAdjust = usePermission("stock.adjustment_cancel");
  const canRecordSale = usePermission("sales.record");
  const canAdjust = usePermission("stock.adjust");
  const [product, setProduct] = useState<Product | null>(null);
  const [purchases, setPurchases] = useState<ProductPurchase[]>([]);
  const [sales, setSales] = useState<ProductSale[]>([]);
  const [adjustments, setAdjustments] = useState<StockAdjustment[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [voidingPurchase, setVoidingPurchase] = useState<ProductPurchase | null>(null);
  const [reassigning, setReassigning] = useState<ProductPurchase | null>(null);
  const [voidingSale, setVoidingSale] = useState<ProductSale | null>(null);
  const [cancellingAdjust, setCancellingAdjust] = useState<StockAdjustment | null>(null);
  const [showSale, setShowSale] = useState(false);
  const [showAdjust, setShowAdjust] = useState(false);
  const [reason, setReason] = useState("");
  const [replacementProductId, setReplacementProductId] = useState("");

  function load(signal?: AbortSignal) {
    if (!gymId || !productId) return Promise.resolve();
    return Promise.all([
      getProduct(gymId, productId, signal),
      listPurchases(gymId, { productId }, signal),
      listSales(gymId, { productId }, signal),
      listStockAdjustments(gymId, { productId }, signal),
      listProducts(gymId, signal),
    ]).then(
      ([
        productResponse,
        purchasesResponse,
        salesResponse,
        adjustmentsResponse,
        productsResponse,
      ]) => {
        setProduct(productResponse.data);
        setPurchases(purchasesResponse.data.items);
        setSales(salesResponse.data.items);
        setAdjustments(adjustmentsResponse.data.items);
        setAllProducts(productsResponse.data.items);
      },
    );
  }

  useEffect(() => {
    if (!gymId || !productId) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    load(controller.signal)
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(
          err instanceof ApiClientError
            ? err.message
            : err instanceof Error
              ? err.message
              : "Unable to load product.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [gymId, productId]);

  function closeDialogs() {
    setVoidingPurchase(null);
    setReassigning(null);
    setVoidingSale(null);
    setCancellingAdjust(null);
    setShowSale(false);
    setShowAdjust(false);
    setReason("");
    setReplacementProductId("");
  }

  async function onTransactionSaved() {
    closeDialogs();
    setError(null);
    try {
      await load();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to refresh product.",
      );
    }
  }

  async function onVoidPurchase(event: FormEvent) {
    event.preventDefault();
    if (!gymId || !canCorrect || !voidingPurchase) return;
    if (!reason.trim()) {
      setError("A non-empty reason is required.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await voidPurchase(gymId, voidingPurchase.id, {
        reason: reason.trim(),
        idempotency_key: crypto.randomUUID(),
      });
      closeDialogs();
      await load();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to void purchase.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function onReassign(event: FormEvent) {
    event.preventDefault();
    if (!gymId || !canCorrect || !reassigning) return;
    if (!replacementProductId) {
      setError("Select a replacement product.");
      return;
    }
    if (!reason.trim()) {
      setError("A non-empty reason is required.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await reassignPurchase(gymId, reassigning.id, {
        replacement_product_id: replacementProductId,
        reason: reason.trim(),
        idempotency_key: crypto.randomUUID(),
      });
      closeDialogs();
      await load();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to reassign purchase.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function onVoidSale(event: FormEvent) {
    event.preventDefault();
    if (!gymId || !canVoidSale || !voidingSale) return;
    if (!reason.trim()) {
      setError("A non-empty reason is required.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await voidSale(gymId, voidingSale.id, {
        reason: reason.trim(),
        idempotency_key: crypto.randomUUID(),
      });
      closeDialogs();
      await load();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to void sale.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function onCancelAdjustment(event: FormEvent) {
    event.preventDefault();
    if (!gymId || !canCancelAdjust || !cancellingAdjust) return;
    if (!reason.trim()) {
      setError("A non-empty reason is required.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await cancelStockAdjustment(gymId, cancellingAdjust.id, {
        reason: reason.trim(),
        idempotency_key: crypto.randomUUID(),
      });
      closeDialogs();
      await load();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to cancel adjustment.",
      );
    } finally {
      setBusy(false);
    }
  }

  const reassignOptions = allProducts.filter((item) => item.id !== reassigning?.product_id);

  if (loading) {
    return (
      <section className="inventory">
        <p className="inventory__muted">Loading…</p>
      </section>
    );
  }

  if (!product) {
    return (
      <section className="inventory">
        <p className="inventory__error" role="alert">
          {error ?? "Product not found."}
        </p>
        <Link className="inventory__back" to="/products">
          <span aria-hidden="true">←</span> Back to products
        </Link>
      </section>
    );
  }

  return (
    <section className="inventory">
      <Link className="inventory__back" to="/products">
        <span aria-hidden="true">←</span> Back to products
      </Link>
      <div className="inventory__toolbar">
        <div>
          <h2>{product.name}</h2>
        </div>
        <div className="inventory__actions">
          {canRecordSale && (
            <button
              type="button"
              className="button button--ghost button--sm"
              onClick={() => setShowSale(true)}
            >
              Record sale
            </button>
          )}
          {canAdjust && (
            <button
              type="button"
              className="button button--ghost button--sm"
              onClick={() => setShowAdjust(true)}
            >
              Decrease stock
            </button>
          )}
        </div>
      </div>
      {error && (
        <p className="inventory__error" role="alert">
          {error}
        </p>
      )}

      <dl className="inventory__detail">
        <div>
          <dt>Qty on hand</dt>
          <dd className="inventory__amount">{product.quantity_on_hand}</dd>
        </div>
        <div>
          <dt>Selling price</dt>
          <dd className="inventory__amount">₹{product.selling_price}</dd>
        </div>
        <div>
          <dt>Stock value</dt>
          <dd className="inventory__amount">
            {product.stock_value != null ? `₹${product.stock_value}` : "—"}
          </dd>
        </div>
        <div>
          <dt>Average cost</dt>
          <dd className="inventory__amount">
            {product.average_cost != null ? `₹${product.average_cost}` : "—"}
          </dd>
        </div>
        <div>
          <dt>Description</dt>
          <dd>{product.description || "—"}</dd>
        </div>
      </dl>

      <h3>Purchases</h3>
      {purchases.length === 0 ? (
        <p className="inventory__empty">No purchases for this product.</p>
      ) : (
        <div className="inventory__table-wrap">
          <table className="inventory__table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Qty</th>
                <th>Cost</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {purchases.map((item) => (
                <tr key={item.id}>
                  <td>{item.purchase_date}</td>
                  <td className="inventory__amount">{item.quantity}</td>
                  <td className="inventory__amount">
                    {item.total_cost != null ? `₹${item.total_cost}` : "—"}
                  </td>
                  <td>
                    <span className={statusClass(item.status)}>{item.status}</span>
                  </td>
                  <td>
                    {item.status === "recorded" && canCorrect && (
                      <div className="inventory__row-actions">
                        <button
                          type="button"
                          className="inventory__text-danger"
                          onClick={() => {
                            setError(null);
                            setReason("");
                            setVoidingPurchase(item);
                          }}
                        >
                          Void
                        </button>
                        <button
                          type="button"
                          className="button button--ghost button--sm"
                          onClick={() => {
                            setError(null);
                            setReason("");
                            setReplacementProductId("");
                            setReassigning(item);
                          }}
                        >
                          Wrong product
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h3>Sales</h3>
      {sales.length === 0 ? (
        <p className="inventory__empty">No sales for this product.</p>
      ) : (
        <div className="inventory__table-wrap">
          <table className="inventory__table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Qty</th>
                <th>Revenue</th>
                <th>COGS</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {sales.map((item) => (
                <tr key={item.id}>
                  <td>{item.sale_date}</td>
                  <td className="inventory__amount">{item.quantity}</td>
                  <td className="inventory__amount">₹{item.revenue_amount}</td>
                  <td className="inventory__amount">
                    {item.cost_amount != null ? `₹${item.cost_amount}` : "—"}
                  </td>
                  <td>
                    <span className={statusClass(item.status)}>{item.status}</span>
                  </td>
                  <td>
                    {item.status === "recorded" && canVoidSale && (
                      <button
                        type="button"
                        className="inventory__text-danger"
                        onClick={() => {
                          setError(null);
                          setReason("");
                          setVoidingSale(item);
                        }}
                      >
                        Void
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h3>Stock adjustments</h3>
      {adjustments.length === 0 ? (
        <p className="inventory__empty">No stock adjustments for this product.</p>
      ) : (
        <div className="inventory__table-wrap">
          <table className="inventory__table">
            <thead>
              <tr>
                <th>Qty</th>
                <th>Reason</th>
                <th>Cost</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {adjustments.map((item) => (
                <tr key={item.id}>
                  <td className="inventory__amount">{item.quantity}</td>
                  <td>
                    {item.reason_code}
                    {item.remark ? ` — ${item.remark}` : ""}
                  </td>
                  <td className="inventory__amount">
                    {item.cost_amount != null ? `₹${item.cost_amount}` : "—"}
                  </td>
                  <td>
                    <span className={statusClass(item.status)}>{item.status}</span>
                  </td>
                  <td>
                    {item.status === "active" && canCancelAdjust && (
                      <button
                        type="button"
                        className="inventory__text-danger"
                        onClick={() => {
                          setError(null);
                          setReason("");
                          setCancellingAdjust(item);
                        }}
                      >
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {voidingPurchase && (
        <Modal title="Void purchase" size="sm" onClose={closeDialogs}>
          <form className="inventory__form inventory__form--modal" onSubmit={onVoidPurchase}>
            <p className="inventory__hint">
              {voidingPurchase.purchase_date} · qty {voidingPurchase.quantity}
            </p>
            <label className="inventory__field">
              <span>Reason</span>
              <input required value={reason} onChange={(e) => setReason(e.target.value)} />
            </label>
            <div className="inventory__actions inventory__actions--end">
              <button type="button" className="button button--secondary" onClick={closeDialogs}>
                Cancel
              </button>
              <button className="button button--danger" type="submit" disabled={busy}>
                {busy ? "Voiding…" : "Confirm void"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {reassigning && (
        <Modal title="Wrong product" size="md" onClose={closeDialogs}>
          <form className="inventory__form inventory__form--modal" onSubmit={onReassign}>
            <p className="inventory__hint">
              Move this purchase to another product. Qty {reassigning.quantity} ·{" "}
              {reassigning.purchase_date}
            </p>
            <label className="inventory__field">
              <span>Replacement product</span>
              <select
                required
                value={replacementProductId}
                onChange={(e) => setReplacementProductId(e.target.value)}
              >
                <option value="">Select product</option>
                {reassignOptions.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="inventory__field">
              <span>Reason</span>
              <input required value={reason} onChange={(e) => setReason(e.target.value)} />
            </label>
            <div className="inventory__actions inventory__actions--end">
              <button type="button" className="button button--secondary" onClick={closeDialogs}>
                Cancel
              </button>
              <button className="button" type="submit" disabled={busy || reassignOptions.length === 0}>
                {busy ? "Saving…" : "Reassign purchase"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {voidingSale && (
        <Modal title="Void sale" size="sm" onClose={closeDialogs}>
          <form className="inventory__form inventory__form--modal" onSubmit={onVoidSale}>
            <p className="inventory__hint">
              {voidingSale.sale_date} · qty {voidingSale.quantity} · ₹{voidingSale.revenue_amount}
            </p>
            <label className="inventory__field">
              <span>Reason</span>
              <input required value={reason} onChange={(e) => setReason(e.target.value)} />
            </label>
            <div className="inventory__actions inventory__actions--end">
              <button type="button" className="button button--secondary" onClick={closeDialogs}>
                Cancel
              </button>
              <button className="button button--danger" type="submit" disabled={busy}>
                {busy ? "Voiding…" : "Confirm void"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {cancellingAdjust && (
        <Modal title="Cancel stock adjustment" size="sm" onClose={closeDialogs}>
          <form className="inventory__form inventory__form--modal" onSubmit={onCancelAdjustment}>
            <p className="inventory__hint">
              qty {cancellingAdjust.quantity} · {cancellingAdjust.reason_code}
            </p>
            <label className="inventory__field">
              <span>Reason</span>
              <input required value={reason} onChange={(e) => setReason(e.target.value)} />
            </label>
            <div className="inventory__actions inventory__actions--end">
              <button type="button" className="button button--secondary" onClick={closeDialogs}>
                Cancel
              </button>
              <button className="button button--danger" type="submit" disabled={busy}>
                {busy ? "Cancelling…" : "Confirm cancel"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {showSale && gymId && canRecordSale && (
        <Modal title="Record sale" size="md" onClose={closeDialogs}>
          <SaleForm
            gymId={gymId}
            initialProductId={product.id}
            onCancel={closeDialogs}
            onSaved={() => void onTransactionSaved()}
          />
        </Modal>
      )}

      {showAdjust && gymId && canAdjust && (
        <Modal title="Decrease stock" size="md" onClose={closeDialogs}>
          <StockAdjustForm
            gymId={gymId}
            initialProductId={product.id}
            onCancel={closeDialogs}
            onSaved={() => void onTransactionSaved()}
          />
        </Modal>
      )}
    </section>
  );
}
