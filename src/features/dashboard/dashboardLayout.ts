import { useCallback, useEffect, useMemo, useState } from "react";

import type { MembershipFilter } from "../../types/members";
import type { MemberMetrics } from "../../types/metrics";

export const DASHBOARD_WIDGET_IDS = [
  "billing.subscription",
  "attendance.visitors_today",
  "attendance.currently_inside",
  "attendance.punches_today",
  "attendance.current_shift",
  "payments.collections_today",
  "payments.collections_mtd",
  "payments.outstanding_total",
  "payments.members_with_outstanding",
  "payments.due_soon",
  "finance.net_cash",
  "finance.surplus",
  "finance.inventory_value",
  "finance.expenses",
  "members.registered",
  "members.active",
  "members.without_active",
  "members.expired",
  "members.expiring",
  "members.new_this_month",
  "workspace.meta",
  "workspace.quick_links",
] as const;

export type DashboardWidgetId = (typeof DASHBOARD_WIDGET_IDS)[number];

export type DashboardWidgetGroup = {
  id: string;
  title: string;
  widgets: { id: DashboardWidgetId; label: string }[];
};

export const DASHBOARD_WIDGET_GROUPS: DashboardWidgetGroup[] = [
  {
    id: "billing",
    title: "Billing",
    widgets: [{ id: "billing.subscription", label: "Subscription billing" }],
  },
  {
    id: "attendance",
    title: "Attendance",
    widgets: [
      { id: "attendance.visitors_today", label: "Visitors today" },
      { id: "attendance.currently_inside", label: "Currently inside" },
      { id: "attendance.punches_today", label: "Punches today" },
      { id: "attendance.current_shift", label: "Current shift" },
    ],
  },
  {
    id: "payments",
    title: "Payments",
    widgets: [
      { id: "payments.collections_today", label: "Collections today" },
      { id: "payments.collections_mtd", label: "Collections this month" },
      { id: "payments.outstanding_total", label: "Outstanding total" },
      { id: "payments.members_with_outstanding", label: "Members with outstanding" },
      { id: "payments.due_soon", label: "Fees due soon" },
    ],
  },
  {
    id: "finance",
    title: "Finance",
    widgets: [
      { id: "finance.net_cash", label: "Net cash (MTD)" },
      { id: "finance.surplus", label: "Est. operating surplus (MTD)" },
      { id: "finance.inventory_value", label: "Inventory value (now)" },
      { id: "finance.expenses", label: "Expenses shortcut" },
    ],
  },
  {
    id: "members",
    title: "Members",
    widgets: [
      { id: "members.registered", label: "Registered" },
      { id: "members.active", label: "Active membership" },
      { id: "members.without_active", label: "Without active membership" },
      { id: "members.expired", label: "Expired membership" },
      { id: "members.expiring", label: "Expiring in 7 days" },
      { id: "members.new_this_month", label: "New this month" },
    ],
  },
  {
    id: "workspace",
    title: "Workspace",
    widgets: [
      { id: "workspace.meta", label: "Role, timezone, currency" },
      { id: "workspace.quick_links", label: "Quick links" },
    ],
  },
];

export type MemberMetricWidget = {
  id: DashboardWidgetId;
  key: keyof MemberMetrics;
  label: string;
  filter?: MembershipFilter;
};

export const MEMBER_METRIC_WIDGETS: MemberMetricWidget[] = [
  { id: "members.registered", key: "total_registered", label: "Registered" },
  { id: "members.active", key: "active_members", label: "Active membership", filter: "active" },
  {
    id: "members.without_active",
    key: "members_without_active_membership",
    label: "Without active membership",
    filter: "without_active_membership",
  },
  {
    id: "members.expired",
    key: "members_with_expired_membership",
    label: "Expired membership",
    filter: "expired",
  },
  {
    id: "members.expiring",
    key: "upcoming_expirations",
    label: "Expiring in 7 days",
    filter: "upcoming_expiration",
  },
  { id: "members.new_this_month", key: "new_members_this_month", label: "New this month" },
];

const STORAGE_PREFIX = "jazba.dashboard.hidden.v1";

export function dashboardLayoutKey(
  userId: string | undefined,
  gymId: string | undefined,
): string {
  return `${STORAGE_PREFIX}:${userId ?? "anon"}:${gymId ?? "none"}`;
}

export function readHiddenWidgetIds(key: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === "string");
  } catch {
    return [];
  }
}

export function writeHiddenWidgetIds(key: string, ids: string[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(ids));
  } catch {
    /* ignore quota / private mode */
  }
}

export function useDashboardLayout(userId?: string, gymId?: string) {
  const storageKey = dashboardLayoutKey(userId, gymId);
  const [hiddenIds, setHiddenIds] = useState<string[]>(() => readHiddenWidgetIds(storageKey));

  useEffect(() => {
    setHiddenIds(readHiddenWidgetIds(storageKey));
  }, [storageKey]);

  const hiddenSet = useMemo(() => new Set(hiddenIds), [hiddenIds]);

  const isVisible = useCallback(
    (id: DashboardWidgetId) => !hiddenSet.has(id),
    [hiddenSet],
  );

  const setHidden = useCallback(
    (next: string[]) => {
      const unique = Array.from(new Set(next));
      setHiddenIds(unique);
      writeHiddenWidgetIds(storageKey, unique);
    },
    [storageKey],
  );

  return {
    hiddenIds,
    hiddenCount: hiddenIds.length,
    isVisible,
    setHidden,
  };
}
