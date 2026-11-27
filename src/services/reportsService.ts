import { apiRequest } from "./apiClient";
import type {
  CashFlowReport,
  EarningsReport,
  InventoryValuationReport,
  ProductProfitReport,
} from "../types/reports";

export async function fetchCashFlowReport(
  gymId: string,
  params: { from: string; to: string },
  signal?: AbortSignal,
) {
  const query = new URLSearchParams(params).toString();
  return apiRequest<CashFlowReport>(`/api/v1/gyms/${gymId}/reports/cash-flow?${query}`, {
    method: "GET",
    signal,
  });
}

export async function fetchEarningsReport(
  gymId: string,
  params: { from: string; to: string; as_of?: string },
  signal?: AbortSignal,
) {
  const search = new URLSearchParams({ from: params.from, to: params.to });
  if (params.as_of) search.set("as_of", params.as_of);
  return apiRequest<EarningsReport>(
    `/api/v1/gyms/${gymId}/reports/earnings?${search.toString()}`,
    { method: "GET", signal },
  );
}

export async function fetchInventoryValuationReport(gymId: string, signal?: AbortSignal) {
  return apiRequest<InventoryValuationReport>(
    `/api/v1/gyms/${gymId}/reports/inventory-valuation`,
    { method: "GET", signal },
  );
}

export async function fetchProductProfitReport(
  gymId: string,
  params: { from: string; to: string },
  signal?: AbortSignal,
) {
  const query = new URLSearchParams(params).toString();
  return apiRequest<ProductProfitReport>(
    `/api/v1/gyms/${gymId}/reports/product-profit?${query}`,
    { method: "GET", signal },
  );
}
