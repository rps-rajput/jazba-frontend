import { apiRequest } from "./apiClient";
import type { Payment, PaymentListData, PaymentReceipt } from "../types/payments";

export async function listMemberPayments(
  gymId: string,
  memberId: string,
  options: { page?: number; pageSize?: number } = {},
  signal?: AbortSignal,
) {
  const params = new URLSearchParams();
  if (options.page) params.set("page", String(options.page));
  if (options.pageSize) params.set("page_size", String(options.pageSize));
  const query = params.toString();
  return apiRequest<PaymentListData>(
    `/api/v1/gyms/${gymId}/members/${memberId}/payments${query ? `?${query}` : ""}`,
    { method: "GET", signal },
  );
}

export async function fetchPayment(
  gymId: string,
  paymentId: string,
  signal?: AbortSignal,
) {
  return apiRequest<Payment>(`/api/v1/gyms/${gymId}/payments/${paymentId}`, {
    method: "GET",
    signal,
  });
}

export async function fetchPaymentReceipt(
  gymId: string,
  paymentId: string,
  signal?: AbortSignal,
) {
  return apiRequest<PaymentReceipt>(
    `/api/v1/gyms/${gymId}/payments/${paymentId}/receipt`,
    { method: "GET", signal },
  );
}
