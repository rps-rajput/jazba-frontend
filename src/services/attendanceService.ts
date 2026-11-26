import { apiRequest } from "./apiClient";
import type {
  AttendanceEditPayload,
  AttendanceListData,
  AttendanceListStatus,
  AttendanceQrPayload,
  AttendanceRecord,
  AttendanceShift,
  AttendanceSource,
  AttendanceTrendGranularity,
  AttendanceTrendsData,
  AttendanceType,
  AttendanceVoidPayload,
  CurrentlyInsideData,
  ManualPunchPayload,
  ManualPunchResult,
  MemberAttendanceSummary,
} from "../types/attendance";
import type { ApiSuccess } from "../types/api";

export async function listAttendance(
  gymId: string,
  options: {
    date?: string;
    from?: string;
    to?: string;
    memberId?: string;
    attendanceType?: AttendanceType | "";
    shift?: AttendanceShift | "";
    source?: AttendanceSource | "";
    status?: AttendanceListStatus;
    page?: number;
    pageSize?: number;
  } = {},
  signal?: AbortSignal,
) {
  const params = new URLSearchParams();
  if (options.date) params.set("date", options.date);
  if (options.from) params.set("from", options.from);
  if (options.to) params.set("to", options.to);
  if (options.memberId) params.set("member_id", options.memberId);
  if (options.attendanceType) params.set("attendance_type", options.attendanceType);
  if (options.shift) params.set("shift", options.shift);
  if (options.source) params.set("source", options.source);
  if (options.status) params.set("status", options.status);
  if (options.page) params.set("page", String(options.page));
  if (options.pageSize) params.set("page_size", String(options.pageSize));
  const query = params.toString();
  return apiRequest<AttendanceListData>(
    `/api/v1/gyms/${gymId}/attendance/${query ? `?${query}` : ""}`,
    { method: "GET", signal },
  );
}

export async function createManualAttendance(
  gymId: string,
  payload: ManualPunchPayload,
  signal?: AbortSignal,
) {
  return apiRequest<ManualPunchResult>(`/api/v1/gyms/${gymId}/attendance/`, {
    method: "POST",
    body: payload,
    signal,
  });
}

export async function fetchAttendance(
  gymId: string,
  attendanceId: string,
  signal?: AbortSignal,
) {
  return apiRequest<AttendanceRecord>(`/api/v1/gyms/${gymId}/attendance/${attendanceId}`, {
    method: "GET",
    signal,
  });
}

export async function editAttendance(
  gymId: string,
  attendanceId: string,
  payload: AttendanceEditPayload,
  signal?: AbortSignal,
) {
  return apiRequest<AttendanceRecord>(`/api/v1/gyms/${gymId}/attendance/${attendanceId}`, {
    method: "PATCH",
    body: payload,
    signal,
  });
}

export async function voidAttendance(
  gymId: string,
  attendanceId: string,
  payload: AttendanceVoidPayload,
  signal?: AbortSignal,
) {
  return apiRequest<AttendanceRecord>(
    `/api/v1/gyms/${gymId}/attendance/${attendanceId}/void`,
    {
      method: "POST",
      body: payload,
      signal,
    },
  );
}

export async function fetchCurrentlyInside(gymId: string, signal?: AbortSignal) {
  return apiRequest<CurrentlyInsideData>(`/api/v1/gyms/${gymId}/attendance/inside`, {
    method: "GET",
    signal,
  });
}

export async function fetchAttendanceTrends(
  gymId: string,
  options: {
    from: string;
    to: string;
    granularity?: AttendanceTrendGranularity;
  },
  signal?: AbortSignal,
) {
  const params = new URLSearchParams({
    from: options.from,
    to: options.to,
    granularity: options.granularity ?? "day",
  });
  return apiRequest<AttendanceTrendsData>(
    `/api/v1/gyms/${gymId}/attendance/trends?${params.toString()}`,
    { method: "GET", signal },
  );
}

export async function listMemberAttendance(
  gymId: string,
  memberId: string,
  options: {
    from?: string;
    to?: string;
    page?: number;
    pageSize?: number;
  } = {},
  signal?: AbortSignal,
) {
  const params = new URLSearchParams();
  if (options.from) params.set("from", options.from);
  if (options.to) params.set("to", options.to);
  if (options.page) params.set("page", String(options.page));
  if (options.pageSize) params.set("page_size", String(options.pageSize));
  const query = params.toString();
  return apiRequest<{ items: AttendanceRecord[] }>(
    `/api/v1/gyms/${gymId}/members/${memberId}/attendance${query ? `?${query}` : ""}`,
    { method: "GET", signal },
  ) as Promise<
    ApiSuccess<{ items: AttendanceRecord[] }> & {
      meta: Record<string, unknown> & { summary?: MemberAttendanceSummary };
    }
  >;
}

export async function fetchAttendanceQr(gymId: string, signal?: AbortSignal) {
  return apiRequest<AttendanceQrPayload>(`/api/v1/gyms/${gymId}/attendance/qr`, {
    method: "GET",
    signal,
  });
}

export async function regenerateAttendanceQr(gymId: string, signal?: AbortSignal) {
  return apiRequest<AttendanceQrPayload>(`/api/v1/gyms/${gymId}/attendance/qr/regenerate`, {
    method: "POST",
    signal,
  });
}
