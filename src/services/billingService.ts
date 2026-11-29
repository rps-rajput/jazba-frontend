import { apiRequest } from "./apiClient";
import type {
  OwnerBillingSummary,
  OwnerInvoice,
  OwnerPayment,
} from "../types/billing";

export async function fetchBillingSummary(gymId: string, signal?: AbortSignal) {
  return apiRequest<OwnerBillingSummary>(`/api/v1/gyms/${gymId}/billing/summary`, {
    method: "GET",
    signal,
  });
}

export async function listBillingInvoices(gymId: string, signal?: AbortSignal) {
  return apiRequest<{ items: OwnerInvoice[] }>(
    `/api/v1/gyms/${gymId}/billing/invoices`,
    { method: "GET", signal },
  );
}

export async function getBillingInvoice(
  gymId: string,
  invoiceId: string,
  signal?: AbortSignal,
) {
  return apiRequest<{ invoice: OwnerInvoice }>(
    `/api/v1/gyms/${gymId}/billing/invoices/${invoiceId}`,
    { method: "GET", signal },
  );
}

export async function listBillingPayments(gymId: string, signal?: AbortSignal) {
  return apiRequest<{ items: OwnerPayment[] }>(
    `/api/v1/gyms/${gymId}/billing/payments`,
    { method: "GET", signal },
  );
}
