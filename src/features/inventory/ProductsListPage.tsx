import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { useAuth } from "../auth/useAuth";
import { useModuleEnabled, usePermission } from "../auth/usePermission";
import { ApiClientError } from "../../services/apiClient";
import { listProducts } from "../../services/inventoryService";
import type { Product } from "../../types/inventory";

import "./InventoryPage.scss";

export function ProductsListPage() {
  const { profile } = useAuth();
  const gymId = profile?.current_gym?.id;
  const canView = usePermission("products.view");
  const canManage = usePermission("products.manage");
  const canPurchase = usePermission("purchases.record");
  const canSale = usePermission("sales.record");
  const canAdjust = usePermission("stock.adjust");
  const moduleOn = useModuleEnabled("inventory");
  const [items, setItems] = useState<Product[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(gymId));

  useEffect(() => {
    if (!gymId || !canView || !moduleOn) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    listProducts(gymId, controller.signal)
      .then((response) => setItems(response.data.items))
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
  }, [gymId, canView, moduleOn]);

  if (!gymId) {
    return (
      <section className="inventory">
        <h2>Products</h2>
        <p className="inventory__empty">No gym is selected.</p>
      </section>
    );
  }

  if (!moduleOn || !canView) {
    return (
      <section className="inventory">
        <h2>Products</h2>
        <p className="inventory__empty">You do not have access to products.</p>
      </section>
    );
  }

  return (
    <section className="inventory">
      <div className="inventory__toolbar">
        <div>
          <h2>Products & inventory</h2>
          <p className="inventory__intro">
            Resale stock only. Gym-use equipment belongs under Expenses.
          </p>
        </div>
        <div className="inventory__actions">
          {canPurchase && (
            <Link className="button button--ghost" to="/products/purchases/new">
              Record purchase
            </Link>
          )}
          {canSale && (
            <Link className="button button--ghost" to="/products/sales/new">
              Record sale
            </Link>
          )}
          {canAdjust && (
            <Link className="button button--ghost" to="/products/adjustments/new">
              Decrease stock
            </Link>
          )}
          {canManage && (
            <Link className="button" to="/products/new">
              Add product
            </Link>
          )}
        </div>
      </div>
      {error && <p className="inventory__error" role="alert">{error}</p>}
      {loading ? (
        <p className="inventory__muted">Loading…</p>
      ) : items.length === 0 ? (
        <p className="inventory__empty">No products yet.</p>
      ) : (
        <table className="inventory__table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Qty</th>
              <th>Sell price</th>
              <th>Stock value</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td>
                  <Link to={`/products/${item.id}`}>{item.name}</Link>
                </td>
                <td>{item.quantity_on_hand}</td>
                <td>₹{item.selling_price}</td>
                <td>{item.stock_value != null ? `₹${item.stock_value}` : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
