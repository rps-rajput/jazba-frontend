import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { useAuth } from "../auth/useAuth";
import { usePermission } from "../auth/usePermission";
import { ApiClientError } from "../../services/apiClient";
import {
  getProduct,
  listPurchases,
  reassignPurchase,
  voidPurchase,
} from "../../services/inventoryService";
import type { Product, ProductPurchase } from "../../types/inventory";
import { listProducts } from "../../services/inventoryService";

import "./InventoryPage.scss";

export function ProductDetailPage() {
  const { productId = "" } = useParams();
  const { profile } = useAuth();
  const gymId = profile?.current_gym?.id;
  const canCorrect = usePermission("purchases.correct");
  const [product, setProduct] = useState<Product | null>(null);
  const [purchases, setPurchases] = useState<ProductPurchase[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  function load(signal?: AbortSignal) {
    if (!gymId || !productId) return Promise.resolve();
    return Promise.all([
      getProduct(gymId, productId, signal),
      listPurchases(gymId, { productId }, signal),
      listProducts(gymId, signal),
    ]).then(([productResponse, purchasesResponse, productsResponse]) => {
      setProduct(productResponse.data);
      setPurchases(purchasesResponse.data.items);
      setAllProducts(productsResponse.data.items);
    });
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
      .map((item) => `${item.name} (${item.id.slice(0, 8)})`)
      .join("\n");
    const target = window.prompt(
      `Wrong product? Enter replacement product id.\n\n${options}`,
    );
    if (target === null || !target.trim()) return;
    const reason = window.prompt("Reason for reassign?");
    if (reason === null || !reason.trim()) return;
    setError(null);
    try {
      await reassignPurchase(gymId, purchase.id, {
        replacement_product_id: target.trim(),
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
        <p className="inventory__error">{error ?? "Product not found."}</p>
        <Link to="/products">← Products</Link>
      </section>
    );
  }

  return (
    <section className="inventory">
      <p>
        <Link to="/products">← Products</Link>
      </p>
      <h2>{product.name}</h2>
      {error && <p className="inventory__error">{error}</p>}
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
    </section>
  );
}
