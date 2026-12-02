import { apiRequest } from "./apiClient";
import type {
  Member,
  MemberCreatePayload,
  MemberListData,
  MemberUpdatePayload,
  MembershipFilter,
} from "../types/members";

export async function listMembers(
  gymId: string,
  options: {
    q?: string;
    membershipFilter?: MembershipFilter;
    page?: number;
    pageSize?: number;
  } = {},
  signal?: AbortSignal,
) {
  const params = new URLSearchParams();
  if (options.q) params.set("q", options.q);
  if (options.membershipFilter) params.set("membership_filter", options.membershipFilter);
  if (options.page) params.set("page", String(options.page));
  if (options.pageSize) params.set("page_size", String(options.pageSize));
  const query = params.toString();
  const path = `/api/v1/gyms/${gymId}/members/${query ? `?${query}` : ""}`;
  return apiRequest<MemberListData>(path, { method: "GET", signal });
}

export async function createMember(
  gymId: string,
  payload: MemberCreatePayload,
  signal?: AbortSignal,
) {
  return apiRequest<Member>(`/api/v1/gyms/${gymId}/members/`, {
    method: "POST",
    body: payload,
    signal,
  });
}

export async function fetchMember(gymId: string, memberId: string, signal?: AbortSignal) {
  return apiRequest<Member>(`/api/v1/gyms/${gymId}/members/${memberId}`, {
    method: "GET",
    signal,
  });
}

export async function updateMember(
  gymId: string,
  memberId: string,
  payload: MemberUpdatePayload,
  signal?: AbortSignal,
) {
  return apiRequest<Member>(`/api/v1/gyms/${gymId}/members/${memberId}`, {
    method: "PATCH",
    body: payload,
    signal,
  });
}

export async function deactivateMember(
  gymId: string,
  memberId: string,
  signal?: AbortSignal,
) {
  return apiRequest<Member>(`/api/v1/gyms/${gymId}/members/${memberId}/deactivate`, {
    method: "POST",
    signal,
  });
}

export async function activateMember(
  gymId: string,
  memberId: string,
  signal?: AbortSignal,
) {
  return apiRequest<Member>(`/api/v1/gyms/${gymId}/members/${memberId}/activate`, {
    method: "POST",
    signal,
  });
}
