import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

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

import "./InventoryPage.scss";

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

  async function onVoid(purchase: ProductPurchase) {
    if (!gymId || !canCorrect) return;
    const reason = window.prompt("Reason to void this purchase?");
    if (reason === null || !reason.trim()) return;
    setError(null);
    try {
      await voidPurchase(gymId, purchase.id, {
        reason: reason.trim(),
        idempotency_key: crypto.randomUUID(),
      });
      await load();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to void purchase.",
      );
    }
  }

  async function onReassign(purchase: ProductPurchase) {
    if (!gymId || !canCorrect) return;
    const options = allProducts
      .filter((item) => item.id !== purchase.product_id)
      .map((item) => `${item.name} [${item.id.slice(0, 8)}]`)
      .join("\n");
    const target = window.prompt(
      `Wrong product? Enter the replacement product id (the short code in brackets is enough).\n\n${options}`,
    );
    if (target === null || !target.trim()) return;
    const typed = target.trim().toLowerCase();
    const candidates = allProducts.filter(
      (item) =>
        item.id !== purchase.product_id &&
        (item.id.toLowerCase() === typed ||
          (typed.length >= 6 && item.id.toLowerCase().startsWith(typed))),
    );
    if (candidates.length !== 1) {
      setError("Replacement product not recognised. Enter the short code shown in the list.");
      return;
    }
    const replacementId = candidates[0].id;
    const reason = window.prompt("Reason for reassign?");
    if (reason === null || !reason.trim()) return;
    setError(null);
    try {
      await reassignPurchase(gymId, purchase.id, {
        replacement_product_id: replacementId,
        reason: reason.trim(),
        idempotency_key: crypto.randomUUID(),
      });
      await load();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to reassign purchase.",
      );
    }
  }

  async function onVoidSale(sale: ProductSale) {
    if (!gymId || !canVoidSale) return;
    const reason = window.prompt("Reason to void this sale?");
    if (reason === null || !reason.trim()) return;
    setError(null);
    try {
      await voidSale(gymId, sale.id, {
        reason: reason.trim(),
        idempotency_key: crypto.randomUUID(),
      });
      await load();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to void sale.",
      );
    }
  }

  async function onCancelAdjustment(row: StockAdjustment) {
    if (!gymId || !canCancelAdjust) return;
    const reason = window.prompt("Reason to cancel this stock adjustment?");
    if (reason === null || !reason.trim()) return;
    setError(null);
    try {
      await cancelStockAdjustment(gymId, row.id, {
        reason: reason.trim(),
        idempotency_key: crypto.randomUUID(),
      });
      await load();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to cancel adjustment.",
      );
    }
  }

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
        <p className="inventory__error" role="alert">{error ?? "Product not found."}</p>
        <Link to="/products">← Products</Link>
      </section>
    );
  }

  return (
    <section className="inventory">
      <p>
        <Link to="/products">← Products</Link>
      </p>
      <div className="inventory__toolbar">
        <h2>{product.name}</h2>
        <div className="inventory__actions">
          {canRecordSale && (
            <Link
              className="button button--ghost"
              to={`/products/sales/new?productId=${product.id}`}
            >
              Record sale
            </Link>
          )}
          {canAdjust && (
            <Link
              className="button button--ghost"
              to={`/products/adjustments/new?productId=${product.id}`}
            >
              Decrease stock
            </Link>
          )}
        </div>
      </div>
      {error && <p className="inventory__error" role="alert">{error}</p>}
      <table className="inventory__table">
        <tbody>
          <tr>
            <th>Qty on hand</th>
            <td>{product.quantity_on_hand}</td>
          </tr>
          <tr>
            <th>Selling price</th>
            <td>₹{product.selling_price}</td>
          </tr>
          <tr>
            <th>Stock value</th>
            <td>{product.stock_value != null ? `₹${product.stock_value}` : "—"}</td>
          </tr>
          <tr>
            <th>Average cost</th>
            <td>{product.average_cost != null ? `₹${product.average_cost}` : "—"}</td>
          </tr>
          <tr>
            <th>Description</th>
            <td>{product.description || "—"}</td>
          </tr>
        </tbody>
      </table>

      <h3>Purchases</h3>
      {purchases.length === 0 ? (
        <p className="inventory__empty">No purchases for this product.</p>
      ) : (
        <table className="inventory__table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Qty</th>
              <th>Cost</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {purchases.map((item) => (
              <tr key={item.id}>
                <td>{item.purchase_date}</td>
                <td>{item.quantity}</td>
                <td>{item.total_cost != null ? `₹${item.total_cost}` : "—"}</td>
                <td>{item.status}</td>
                <td>
                  {item.status === "recorded" && canCorrect && (
                    <div className="inventory__actions">
                      <button type="button" className="button button--ghost" onClick={() => onVoid(item)}>
                        Void
                      </button>
                      <button
                        type="button"
                        className="button button--ghost"
                        onClick={() => onReassign(item)}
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
      )}

      <h3>Sales</h3>
      {sales.length === 0 ? (
        <p className="inventory__empty">No sales for this product.</p>
      ) : (
        <table className="inventory__table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Qty</th>
              <th>Revenue</th>
              <th>COGS</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {sales.map((item) => (
              <tr key={item.id}>
                <td>{item.sale_date}</td>
                <td>{item.quantity}</td>
                <td>₹{item.revenue_amount}</td>
                <td>{item.cost_amount != null ? `₹${item.cost_amount}` : "—"}</td>
                <td>{item.status}</td>
                <td>
                  {item.status === "recorded" && canVoidSale && (
                    <button
                      type="button"
                      className="button button--ghost"
                      onClick={() => onVoidSale(item)}
                    >
                      Void
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h3>Stock adjustments</h3>
      {adjustments.length === 0 ? (
        <p className="inventory__empty">No stock adjustments for this product.</p>
      ) : (
        <table className="inventory__table">
          <thead>
            <tr>
              <th>Qty</th>
              <th>Reason</th>
              <th>Cost</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {adjustments.map((item) => (
              <tr key={item.id}>
                <td>{item.quantity}</td>
                <td>
                  {item.reason_code}
                  {item.remark ? ` — ${item.remark}` : ""}
                </td>
                <td>{item.cost_amount != null ? `₹${item.cost_amount}` : "—"}</td>
                <td>{item.status}</td>
                <td>
                  {item.status === "active" && canCancelAdjust && (
                    <button
                      type="button"
                      className="button button--ghost"
                      onClick={() => onCancelAdjustment(item)}
                    >
                      Cancel
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
