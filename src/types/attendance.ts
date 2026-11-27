export type AttendanceType = "in" | "out";
export type AttendanceShift = "morning" | "evening";
export type AttendanceSource = "qr" | "manual";
export type AttendanceListStatus = "valid" | "voided" | "all";
export type AttendanceTrendGranularity = "day" | "week" | "month";

export type PublicAttendanceLookup = {
  gym_name: string;
  branch_name: string;
  timezone: string;
  server_time: string;
  current_shift: AttendanceShift;
};

export type PublicAttendancePunchResult = {
  result: "recorded" | "duplicate";
  id?: string;
  member_code: string;
  attendance_type: AttendanceType;
  shift: AttendanceShift;
  attendance_date: string;
  punched_at: string;
  branch_name: string;
};

export type PublicAttendancePunchPayload = {
  member_code: string;
  attendance_type: AttendanceType;
};

export type AttendanceRecord = {
  id: string;
  gym_id: string;
  branch_id: string;
  member_id: string;
  membership_id: string;
  member_code: string | null;
  full_name: string | null;
  attendance_date: string;
  shift: AttendanceShift | string;
  attendance_type: AttendanceType | string;
  punched_at: string;
  source: AttendanceSource | string;
  qr_token_id: string | null;
  recorded_by_user_id: string | null;
  note: string | null;
  voided_at: string | null;
  voided_by_user_id: string | null;
  void_reason: string | null;
  created_at: string | null;
  updated_at: string | null;
  events?: AttendanceRecordEvent[];
};

export type AttendanceRecordEvent = {
  id: string;
  action: "edited" | "voided" | string;
  actor_user_id: string | null;
  reason: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  created_at: string | null;
};

export type AttendanceListData = {
  items: AttendanceRecord[];
};

export type ManualPunchPayload = {
  member_id: string;
  attendance_type: AttendanceType;
  punched_at?: string | null;
  note?: string | null;
};

export type ManualPunchResult = PublicAttendancePunchResult & {
  source?: string;
  recorded_by_user_id?: string;
  note?: string | null;
  member_id?: string;
};

export type AttendanceEditPayload = {
  attendance_type?: AttendanceType;
  punched_at?: string | null;
  note?: string | null;
  reason: string;
};

export type AttendanceVoidPayload = {
  reason: string;
};

export type AttendanceMetrics = {
  date: string;
  morning_in: number;
  morning_out: number;
  evening_in: number;
  evening_out: number;
  total_punches: number;
  distinct_visitors: number;
  visits: number;
  currently_inside: number;
  current_shift: AttendanceShift | string | null;
};

export type CurrentlyInsideData = {
  date: string;
  shift: AttendanceShift | string;
  count: number;
  items: Array<{
    attendance_id: string;
    member_id: string;
    member_code: string | null;
    full_name: string | null;
    punched_at: string | null;
    source: string;
  }>;
};

export type AttendanceTrendsData = {
  from: string;
  to: string;
  granularity: AttendanceTrendGranularity;
  buckets: Array<{
    period_start: string;
    total_punches: number;
    distinct_visitors: number;
    visits: number;
  }>;
};

export type MemberAttendanceSummary = {
  last_visit_date: string | null;
  last_punch_at: string | null;
  visit_days_last_30: number;
  visits_last_30: number;
  total_visit_days: number;
};

export type AttendanceQrPayload = {
  token: string;
  attendance_url: string;
  issued_at: string;
  branch_id: string;
  branch_name: string;
};
