import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { Modal } from "../../components/Modal";
import { useAuth } from "../auth/useAuth";
import { useModuleEnabled, usePermission } from "../auth/usePermission";
import { ApiClientError } from "../../services/apiClient";
import { useIsPhone } from "../../lib/useIsPhone";
import { listProducts } from "../../services/inventoryService";
import type { Product } from "../../types/inventory";
import { ProductForm } from "./ProductForm";
import { PurchaseForm } from "./PurchaseForm";
import { SaleForm } from "./SaleForm";
import { StockAdjustForm } from "./StockAdjustForm";

import "./InventoryPage.scss";

type InventoryModal = "create" | "purchase" | "sale" | "adjust" | null;

export function ProductsListPage() {
  const { profile } = useAuth();
  const gymId = profile?.current_gym?.id;
  const canView = usePermission("products.view");
  const canManage = usePermission("products.manage");
  const canPurchase = usePermission("purchases.record");
  const canSale = usePermission("sales.record");
  const canAdjust = usePermission("stock.adjust");
  const moduleOn = useModuleEnabled("inventory");
  const navigate = useNavigate();
  const isPhone = useIsPhone();
  const [items, setItems] = useState<Product[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(gymId));
  const [modal, setModal] = useState<InventoryModal>(null);

  function refreshProducts(signal?: AbortSignal) {
    if (!gymId || !canView || !moduleOn) return Promise.resolve();
    return listProducts(gymId, signal).then((response) => setItems(response.data.items));
  }

  useEffect(() => {
    if (!gymId || !canView || !moduleOn) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    refreshProducts(controller.signal)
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

  function closeModal() {
    setModal(null);
  }

  function onTransactionSaved(productId: string) {
    setModal(null);
    void refreshProducts();
    navigate(`/products/${productId}`);
  }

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
            <button
              type="button"
              className="button button--ghost button--sm"
              onClick={() => setModal("purchase")}
            >
              Record purchase
            </button>
          )}
          {canSale && (
            <button
              type="button"
              className="button button--ghost button--sm"
              onClick={() => setModal("sale")}
            >
              Record sale
            </button>
          )}
          {canAdjust && (
            <button
              type="button"
              className="button button--ghost button--sm"
              onClick={() => setModal("adjust")}
            >
              Decrease stock
            </button>
          )}
          {canManage && (
            <button type="button" className="button button--sm" onClick={() => setModal("create")}>
              Add product
            </button>
          )}
        </div>
      </div>
      {error && (
        <p className="inventory__error" role="alert">
          {error}
        </p>
      )}
      {loading ? (
        <p className="inventory__muted">Loading…</p>
      ) : items.length === 0 ? (
        <p className="inventory__empty">No products yet.</p>
      ) : (
        <>
        {isPhone && (
        <ul className="jazba-cards inventory__cards">
          {items.map((item) => (
            <li key={item.id} className="jazba-card">
              <div className="jazba-card__title">
                <Link className="inventory__link" to={`/products/${item.id}`}>
                  {item.name}
                </Link>
              </div>
              <dl>
                <div className="jazba-card__row">
                  <dt>Qty</dt>
                  <dd className="inventory__amount">{item.quantity_on_hand}</dd>
                </div>
                <div className="jazba-card__row">
                  <dt>Sell price</dt>
                  <dd className="inventory__amount">₹{item.selling_price}</dd>
                </div>
                <div className="jazba-card__row">
                  <dt>Stock value</dt>
                  <dd className="inventory__amount">
                    {item.stock_value != null ? `₹${item.stock_value}` : "—"}
                  </dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
        )}
        {!isPhone && (
        <div className="inventory__table-wrap jazba-desktop-table">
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
                    <Link className="inventory__link" to={`/products/${item.id}`}>
                      {item.name}
                    </Link>
                  </td>
                  <td className="inventory__amount">{item.quantity_on_hand}</td>
                  <td className="inventory__amount">₹{item.selling_price}</td>
                  <td className="inventory__amount">
                    {item.stock_value != null ? `₹${item.stock_value}` : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        )}
        </>
      )}

      {modal === "create" && canManage && (
        <Modal title="Add product" size="md" onClose={closeModal}>
          <ProductForm
            gymId={gymId}
            onCancel={closeModal}
            onSaved={(product) => {
              closeModal();
              navigate(`/products/${product.id}`);
            }}
          />
        </Modal>
      )}

      {modal === "purchase" && canPurchase && (
        <Modal title="Record purchase" size="md" onClose={closeModal}>
          <PurchaseForm gymId={gymId} onCancel={closeModal} onSaved={onTransactionSaved} />
        </Modal>
      )}

      {modal === "sale" && canSale && (
        <Modal title="Record sale" size="md" onClose={closeModal}>
          <SaleForm gymId={gymId} onCancel={closeModal} onSaved={onTransactionSaved} />
        </Modal>
      )}

      {modal === "adjust" && canAdjust && (
        <Modal title="Decrease stock" size="md" onClose={closeModal}>
          <StockAdjustForm gymId={gymId} onCancel={closeModal} onSaved={onTransactionSaved} />
        </Modal>
      )}
    </section>
  );
}
