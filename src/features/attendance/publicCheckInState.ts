import {
  formatTimeInZone,
  titleAttendanceType,
  titleShift,
} from "../../lib/gymTime";
import type { PublicAttendancePunchResult } from "../../types/attendance";

export type PublicCheckInView =
  | { kind: "loading" }
  | { kind: "ready" }
  | { kind: "qr_invalid"; message: string }
  | { kind: "not_configured"; message: string }
  | { kind: "rate_limited"; message: string }
  | { kind: "form_error"; message: string }
  | { kind: "success"; message: string }
  | { kind: "duplicate"; message: string };

export type PublicCheckInState = {
  view: PublicCheckInView;
};

export type PublicCheckInAction =
  | { type: "lookup_start" }
  | { type: "lookup_ok" }
  | { type: "lookup_error"; code: string; message: string }
  | { type: "punch_error"; code: string; message: string }
  | {
      type: "punch_ok";
      result: PublicAttendancePunchResult;
      timeZone: string;
    }
  | { type: "clear_feedback" };

const DEFAULT_QR_INVALID = "This QR code is invalid or has expired.";
const DEFAULT_MEMBERSHIP = "Membership is inactive or expired.";
const DEFAULT_RATE_LIMITED = "Too many attempts. Please wait a moment and try again.";
const DEFAULT_NOT_CONFIGURED = "Attendance check-in is not configured for this gym.";

export function initialPublicCheckInState(): PublicCheckInState {
  return { view: { kind: "loading" } };
}

export function publicCheckInReducer(
  state: PublicCheckInState,
  action: PublicCheckInAction,
): PublicCheckInState {
  switch (action.type) {
    case "lookup_start":
      return { view: { kind: "loading" } };
    case "lookup_ok":
      return { view: { kind: "ready" } };
    case "clear_feedback":
      return state.view.kind === "success" ||
        state.view.kind === "duplicate" ||
        state.view.kind === "form_error" ||
        state.view.kind === "rate_limited"
        ? { view: { kind: "ready" } }
        : state;
    case "lookup_error":
      return { view: mapLookupError(action.code, action.message) };
    case "punch_error":
      return { view: mapPunchError(action.code, action.message) };
    case "punch_ok": {
      const when = formatTimeInZone(action.result.punched_at, action.timeZone);
      const shiftType = `${titleShift(action.result.shift)} ${titleAttendanceType(action.result.attendance_type)}`;
      if (action.result.result === "duplicate") {
        return {
          view: {
            kind: "duplicate",
            message: `Already recorded: ${shiftType} at ${when}`,
          },
        };
      }
      return {
        view: {
          kind: "success",
          message: `${shiftType} recorded at ${when}`,
        },
      };
    }
    default:
      return state;
  }
}

function mapLookupError(code: string, message: string): PublicCheckInView {
  if (code === "QR_INVALID" || code === "HTTP_ERROR") {
    return { kind: "qr_invalid", message: message || DEFAULT_QR_INVALID };
  }
  if (code === "ATTENDANCE_NOT_CONFIGURED" || code === "SERVICE_UNAVAILABLE") {
    return { kind: "not_configured", message: message || DEFAULT_NOT_CONFIGURED };
  }
  if (code === "RATE_LIMITED") {
    return { kind: "rate_limited", message: message || DEFAULT_RATE_LIMITED };
  }
  return { kind: "qr_invalid", message: message || DEFAULT_QR_INVALID };
}

function mapPunchError(code: string, message: string): PublicCheckInView {
  if (code === "QR_INVALID") {
    return { kind: "qr_invalid", message: message || DEFAULT_QR_INVALID };
  }
  if (code === "RATE_LIMITED") {
    return { kind: "rate_limited", message: message || DEFAULT_RATE_LIMITED };
  }
  if (code === "MEMBER_NOT_FOUND" || code === "VALIDATION_ERROR") {
    return {
      kind: "form_error",
      message: message || "Member ID not found. Check the ID and try again.",
    };
  }
  if (code === "MEMBERSHIP_NOT_ACTIVE" || code === "MEMBER_INACTIVE") {
    return { kind: "form_error", message: message || DEFAULT_MEMBERSHIP };
  }
  if (code === "ATTENDANCE_NOT_CONFIGURED" || code === "SERVICE_UNAVAILABLE") {
    return { kind: "not_configured", message: message || DEFAULT_NOT_CONFIGURED };
  }
  return {
    kind: "form_error",
    message: message || "Unable to record attendance. Please try again.",
  };
}
