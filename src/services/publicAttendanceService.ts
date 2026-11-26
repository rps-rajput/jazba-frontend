import { apiRequest } from "./apiClient";
import type {
  PublicAttendanceLookup,
  PublicAttendancePunchPayload,
  PublicAttendancePunchResult,
} from "../types/attendance";

export async function lookupPublicAttendance(token: string, signal?: AbortSignal) {
  return apiRequest<PublicAttendanceLookup>(`/api/v1/public/attendance/${encodeURIComponent(token)}`, {
    method: "GET",
    auth: false,
    signal,
  });
}

export async function punchPublicAttendance(
  token: string,
  payload: PublicAttendancePunchPayload,
  signal?: AbortSignal,
) {
  return apiRequest<PublicAttendancePunchResult>(
    `/api/v1/public/attendance/${encodeURIComponent(token)}/punches`,
    {
      method: "POST",
      body: payload,
      auth: false,
      signal,
    },
  );
}
