import type { Member, MembershipSummary } from "../../types/members";
import type { MembershipPlan } from "../../types/plans";

/** Days before the end date at which "Renew" is offered for a live membership. */
export const RENEW_WINDOW_DAYS = 7;

export function isLiveStatus(status: string): boolean {
  return status === "active" || status === "upcoming";
}

/** History plus the current membership, de-duplicated. */
export function allMemberships(member: Member): MembershipSummary[] {
  const rows = [...(member.membership_history ?? [])];
  if (member.current_membership && !rows.some((row) => row.id === member.current_membership?.id)) {
    rows.unshift(member.current_membership);
  }
  return rows;
}

export function liveMemberships(member: Member): MembershipSummary[] {
  return allMemberships(member).filter((row) => isLiveStatus(row.status));
}

/** The membership with the latest end date (what Renew continues from). */
export function latestMembership(member: Member): MembershipSummary | null {
  const rows = allMemberships(member).filter(
    (row) => row.status !== "discontinued" && row.status !== "suspended",
  );
  if (rows.length === 0) return null;
  return rows.reduce((best, row) => (row.end_date > best.end_date ? row : best));
}

export function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().slice(0, 10);
}

export function daysBetween(fromIso: string, toIso: string): number {
  const [fy, fm, fd] = fromIso.split("-").map(Number);
  const [ty, tm, td] = toIso.split("-").map(Number);
  return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86_400_000);
}

export type MemberMembershipActions = {
  /** Enroll for first-time or lapsed members, Upgrade when a plan is live. */
  primary: "enroll" | "upgrade";
  showRenew: boolean;
};

/**
 * Which membership actions apply today:
 * - live plan -> Upgrade plan (+ Renew only when it ends within the renew window)
 * - no live plan, has history -> Renew (Enroll only if the caller cannot renew)
 * - no history -> Enroll
 */
export function membershipActions(
  member: Member,
  today: string,
  perms: { canEnroll: boolean; canRenew: boolean },
): { enroll: boolean; upgrade: boolean; renew: boolean } {
  const rows = allMemberships(member);
  const live = rows.filter((row) => isLiveStatus(row.status));
  if (live.length > 0) {
    const lastEnd = live.reduce((max, row) => (row.end_date > max ? row.end_date : max), "");
    const nearEnd = daysBetween(today, lastEnd) <= RENEW_WINDOW_DAYS;
    return {
      enroll: false,
      upgrade: perms.canEnroll,
      renew: perms.canRenew && nearEnd,
    };
  }
  if (rows.length === 0) {
    return { enroll: perms.canEnroll, upgrade: false, renew: false };
  }
  return {
    enroll: perms.canEnroll && !perms.canRenew,
    upgrade: false,
    renew: perms.canRenew,
  };
}

/** Months count as 30 days; used only to compare plan lengths. */
export function planSpanDays(unit: string, value: number): number {
  return unit === "months" ? value * 30 : value;
}

/** Mirrors the backend rule: a higher-priced or longer plan. */
export function isUpgradeTarget(old: MembershipSummary, plan: MembershipPlan): boolean {
  if (plan.id === old.plan_id) return false;
  if (Number(plan.price) > Number(old.base_price)) return true;
  return (
    planSpanDays(plan.duration_unit, plan.duration_value) >
    planSpanDays(old.duration_unit, old.duration_value)
  );
}
