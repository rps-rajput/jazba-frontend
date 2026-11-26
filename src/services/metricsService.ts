import { apiRequest } from "./apiClient";
import type { AttendanceMetrics } from "../types/attendance";
import type { MemberMetrics, PaymentMetrics } from "../types/metrics";

export async function fetchMemberMetrics(
  gymId: string,
  options: { expiringWithinDays?: number } = {},
  signal?: AbortSignal,
) {
  const params = new URLSearchParams();
  if (options.expiringWithinDays !== undefined) {
    params.set("expiring_within_days", String(options.expiringWithinDays));
  }
  const query = params.toString();
  return apiRequest<MemberMetrics>(
    `/api/v1/gyms/${gymId}/metrics/members${query ? `?${query}` : ""}`,
    { signal },
  );
}

export async function fetchPaymentMetrics(gymId: string, signal?: AbortSignal) {
  return apiRequest<PaymentMetrics>(`/api/v1/gyms/${gymId}/metrics/payments`, {
    signal,
  });
}

export async function fetchAttendanceMetrics(
  gymId: string,
  options: { date?: string } = {},
  signal?: AbortSignal,
) {
  const params = new URLSearchParams();
  if (options.date) params.set("date", options.date);
  const query = params.toString();
  return apiRequest<AttendanceMetrics>(
    `/api/v1/gyms/${gymId}/metrics/attendance${query ? `?${query}` : ""}`,
    { signal },
  );
}
