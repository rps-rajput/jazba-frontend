import { apiRequest } from "./apiClient";
import type {
  Payment,
  PaymentDuesData,
  PaymentListData,
  PaymentReceipt,
  PaymentRecordPayload,
} from "../types/payments";

export async function listPayments(
  gymId: string,
  options: {
    memberId?: string;
    membershipId?: string;
    method?: string;
    status?: string;
    page?: number;
    pageSize?: number;
  } = {},
  signal?: AbortSignal,
) {
  const params = new URLSearchParams();
  if (options.memberId) params.set("member_id", options.memberId);
  if (options.membershipId) params.set("membership_id", options.membershipId);
  if (options.method) params.set("method", options.method);
  if (options.status) params.set("status", options.status);
  if (options.page) params.set("page", String(options.page));
  if (options.pageSize) params.set("page_size", String(options.pageSize));
  const query = params.toString();
  return apiRequest<PaymentListData>(
    `/api/v1/gyms/${gymId}/payments/${query ? `?${query}` : ""}`,
    { method: "GET", signal },
  );
}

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

export async function listPaymentDues(
  gymId: string,
  options: {
    page?: number;
    pageSize?: number;
    dueWithinDays?: number;
    overdue?: boolean;
  } = {},
  signal?: AbortSignal,
) {
  const params = new URLSearchParams();
  if (options.page) params.set("page", String(options.page));
  if (options.pageSize) params.set("page_size", String(options.pageSize));
  if (options.overdue) {
    params.set("overdue", "true");
  } else if (options.dueWithinDays != null) {
    params.set("due_within_days", String(options.dueWithinDays));
  }
  const query = params.toString();
  return apiRequest<PaymentDuesData>(
    `/api/v1/gyms/${gymId}/payments/dues${query ? `?${query}` : ""}`,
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

export async function recordPayment(
  gymId: string,
  payload: PaymentRecordPayload,
  signal?: AbortSignal,
) {
  return apiRequest<Payment>(`/api/v1/gyms/${gymId}/payments/`, {
    method: "POST",
    body: payload,
    signal,
  });
}

export async function reversePayment(
  gymId: string,
  paymentId: string,
  reason: string,
  signal?: AbortSignal,
) {
  return apiRequest<Payment>(`/api/v1/gyms/${gymId}/payments/${paymentId}/reverse`, {
    method: "POST",
    body: { reason },
    signal,
  });
}
