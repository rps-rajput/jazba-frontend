export type MemberMetrics = {
  as_of_date: string;
  expiring_within_days: number;
  total_registered: number;
  active_members: number;
  members_with_expired_membership: number;
  upcoming_expirations: number;
  new_members_this_month: number;
  members_without_active_membership: number;
};

export type PaymentMetrics = {
  as_of_date: string;
  timezone: string;
  currency_code: string;
  collections_today: string;
  collections_this_month: string;
  outstanding_total: string;
  members_with_outstanding: number;
  due_soon_members: number;
  due_soon_outstanding: string;
  due_soon_window_days: number;
  payments_recorded_this_month: number;
  payments_reversed_this_month: number;
};

export type { AttendanceMetrics } from "./attendance";
