import { apiRequest } from "./apiClient";
import type {
  PaymentMethod,
  Product,
  ProductPurchase,
  ProductSale,
  StockAdjustment,
  StockAdjustmentReason,
} from "../types/inventory";

export async function listProducts(gymId: string, signal?: AbortSignal) {
  return apiRequest<{ items: Product[] }>(`/api/v1/gyms/${gymId}/products/`, {
    method: "GET",
    signal,
  });
}

export async function createProduct(
  gymId: string,
  payload: { name: string; description?: string | null; selling_price: string },
) {
  return apiRequest<Product>(`/api/v1/gyms/${gymId}/products/`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getProduct(gymId: string, productId: string, signal?: AbortSignal) {
  return apiRequest<Product>(`/api/v1/gyms/${gymId}/products/${productId}`, {
    method: "GET",
    signal,
  });
}

export async function updateProduct(
  gymId: string,
  productId: string,
  payload: { name?: string; description?: string | null; selling_price?: string },
) {
  return apiRequest<Product>(`/api/v1/gyms/${gymId}/products/${productId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function listPurchases(
  gymId: string,
  options: { productId?: string; status?: string } = {},
  signal?: AbortSignal,
) {
  const params = new URLSearchParams();
  if (options.productId) params.set("product_id", options.productId);
  if (options.status) params.set("status", options.status);
  const query = params.toString();
  return apiRequest<{ items: ProductPurchase[] }>(
    `/api/v1/gyms/${gymId}/product-purchases/${query ? `?${query}` : ""}`,
    { method: "GET", signal },
  );
}

export async function recordPurchase(
  gymId: string,
  payload: {
    product_id: string;
    quantity: number;
    total_cost?: string;
    unit_cost?: string;
    method: PaymentMethod;
    purchase_date: string;
    remarks?: string | null;
    idempotency_key: string;
  },
) {
  return apiRequest<ProductPurchase>(`/api/v1/gyms/${gymId}/product-purchases/`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function voidPurchase(
  gymId: string,
  purchaseId: string,
  payload: { reason: string; idempotency_key: string },
) {
  return apiRequest<ProductPurchase>(
    `/api/v1/gyms/${gymId}/product-purchases/${purchaseId}/void`,
    { method: "POST", body: JSON.stringify(payload) },
  );
}

export async function reassignPurchase(
  gymId: string,
  purchaseId: string,
  payload: {
    replacement_product_id: string;
    reason: string;
    idempotency_key: string;
  },
) {
  return apiRequest<ProductPurchase>(
    `/api/v1/gyms/${gymId}/product-purchases/${purchaseId}/reassign-product`,
    { method: "POST", body: JSON.stringify(payload) },
  );
}

export async function listSales(
  gymId: string,
  options: { productId?: string; status?: string } = {},
  signal?: AbortSignal,
) {
  const params = new URLSearchParams();
  if (options.productId) params.set("product_id", options.productId);
  if (options.status) params.set("status", options.status);
  const query = params.toString();
  return apiRequest<{ items: ProductSale[] }>(
    `/api/v1/gyms/${gymId}/product-sales/${query ? `?${query}` : ""}`,
    { method: "GET", signal },
  );
}

export async function recordSale(
  gymId: string,
  payload: {
    product_id: string;
    quantity: number;
    unit_price: string;
    method: PaymentMethod;
    sale_date: string;
    remarks?: string | null;
    idempotency_key: string;
  },
) {
  return apiRequest<ProductSale>(`/api/v1/gyms/${gymId}/product-sales/`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function voidSale(
  gymId: string,
  saleId: string,
  payload: { reason: string; idempotency_key: string },
) {
  return apiRequest<ProductSale>(`/api/v1/gyms/${gymId}/product-sales/${saleId}/void`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function listStockAdjustments(
  gymId: string,
  options: { productId?: string; status?: string } = {},
  signal?: AbortSignal,
) {
  const params = new URLSearchParams();
  if (options.productId) params.set("product_id", options.productId);
  if (options.status) params.set("status", options.status);
  const query = params.toString();
  return apiRequest<{ items: StockAdjustment[] }>(
    `/api/v1/gyms/${gymId}/stock-adjustments/${query ? `?${query}` : ""}`,
    { method: "GET", signal },
  );
}

export async function recordStockAdjustment(
  gymId: string,
  payload: {
    product_id: string;
    quantity: number;
    reason_code: StockAdjustmentReason;
    remark: string;
    idempotency_key: string;
  },
) {
  return apiRequest<StockAdjustment>(`/api/v1/gyms/${gymId}/stock-adjustments/`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function cancelStockAdjustment(
  gymId: string,
  adjustmentId: string,
  payload: { reason: string; idempotency_key: string },
) {
  return apiRequest<StockAdjustment>(
    `/api/v1/gyms/${gymId}/stock-adjustments/${adjustmentId}/cancel`,
    { method: "POST", body: JSON.stringify(payload) },
  );
}
