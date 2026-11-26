export type AttendanceType = "in" | "out";
export type AttendanceShift = "morning" | "evening";
export type AttendanceSource = "qr" | "manual";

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
