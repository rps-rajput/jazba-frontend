import { useEffect, useReducer, useState, type FormEvent } from "react";
import { useParams } from "react-router-dom";

import {
  createServerOffsetClock,
  formatTimeInZone,
  shiftForInstant,
  titleShift,
} from "../../lib/gymTime";
import { normalizeMemberCode } from "../../lib/memberCode";
import { ApiClientError } from "../../services/apiClient";
import {
  lookupPublicAttendance,
  punchPublicAttendance,
} from "../../services/publicAttendanceService";
import type { AttendanceType, PublicAttendanceLookup } from "../../types/attendance";
import {
  initialPublicCheckInState,
  publicCheckInReducer,
} from "./publicCheckInState";

import "./PublicCheckInPage.scss";

export function PublicCheckInPage() {
  const { token = "" } = useParams<{ token: string }>();
  const [state, dispatch] = useReducer(publicCheckInReducer, undefined, initialPublicCheckInState);
  const [lookup, setLookup] = useState<PublicAttendanceLookup | null>(null);
  const [clockLabel, setClockLabel] = useState("");
  const [shiftPreview, setShiftPreview] = useState("");
  const [memberCode, setMemberCode] = useState("");
  const [attendanceType, setAttendanceType] = useState<"" | AttendanceType>("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!token) {
      dispatch({
        type: "lookup_error",
        code: "QR_INVALID",
        message: "This QR code is invalid or has expired.",
      });
      return;
    }

    const controller = new AbortController();
    dispatch({ type: "lookup_start" });
    lookupPublicAttendance(token, controller.signal)
      .then((response) => {
        setLookup(response.data);
        dispatch({ type: "lookup_ok" });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        if (error instanceof ApiClientError) {
          dispatch({
            type: "lookup_error",
            code: error.code,
            message: error.message,
          });
          return;
        }
        dispatch({
          type: "lookup_error",
          code: "QR_INVALID",
          message: "This QR code is invalid or has expired.",
        });
      });

    return () => controller.abort();
  }, [token]);

  useEffect(() => {
    if (!lookup) return;
    const clock = createServerOffsetClock(lookup.server_time);
    const tick = () => {
      const now = clock.now();
      setClockLabel(formatTimeInZone(now, lookup.timezone, {
        weekday: "short",
        hour: "numeric",
        minute: "2-digit",
        second: "2-digit",
      }));
      setShiftPreview(titleShift(shiftForInstant(now, lookup.timezone)));
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [lookup]);

  const blocking =
    state.view.kind === "loading" ||
    state.view.kind === "qr_invalid" ||
    state.view.kind === "not_configured";

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || !lookup || submitting) return;
    if (!attendanceType) {
      dispatch({
        type: "punch_error",
        code: "VALIDATION_ERROR",
        message: "Select IN or OUT before submitting.",
      });
      return;
    }

    let normalized: string;
    try {
      normalized = normalizeMemberCode(memberCode);
    } catch (error) {
      dispatch({
        type: "punch_error",
        code: "VALIDATION_ERROR",
        message: error instanceof Error ? error.message : "Invalid member ID.",
      });
      return;
    }

    setSubmitting(true);
    dispatch({ type: "clear_feedback" });
    try {
      const response = await punchPublicAttendance(token, {
        member_code: normalized,
        attendance_type: attendanceType,
      });
      dispatch({
        type: "punch_ok",
        result: response.data,
        timeZone: lookup.timezone,
      });
      setMemberCode("");
    } catch (error) {
      if (error instanceof ApiClientError) {
        dispatch({
          type: "punch_error",
          code: error.code,
          message: error.message,
        });
      } else {
        dispatch({
          type: "punch_error",
          code: "HTTP_ERROR",
          message: "Unable to record attendance. Please try again.",
        });
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (state.view.kind === "loading") {
    return (
      <div className="public-checkin public-checkin--center" aria-busy="true">
        <p>Loading check-in…</p>
      </div>
    );
  }

  if (state.view.kind === "qr_invalid" || state.view.kind === "not_configured") {
    return (
      <div className="public-checkin public-checkin--center">
        <h2>{state.view.kind === "not_configured" ? "Unavailable" : "Invalid QR"}</h2>
        <p className="public-checkin__error">{state.view.message}</p>
      </div>
    );
  }

  return (
    <form className="public-checkin" onSubmit={onSubmit}>
      <div className="public-checkin__gym">
        <h2>{lookup?.gym_name ?? "Gym"}</h2>
        <p>{lookup?.branch_name}</p>
      </div>

      <div className="public-checkin__clock" aria-live="polite">
        <p className="public-checkin__clock-time">{clockLabel || "—"}</p>
        <p className="public-checkin__clock-shift">{shiftPreview} shift</p>
      </div>

      {state.view.kind === "success" && (
        <p className="public-checkin__success">{state.view.message}</p>
      )}
      {state.view.kind === "duplicate" && (
        <p className="public-checkin__success">{state.view.message}</p>
      )}
      {(state.view.kind === "form_error" || state.view.kind === "rate_limited") && (
        <p className="public-checkin__error">{state.view.message}</p>
      )}

      <div className="public-checkin__field">
        <label htmlFor="public-member-code">Member ID</label>
        <input
          id="public-member-code"
          name="member_code"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          placeholder="M00001"
          value={memberCode}
          onChange={(event) => setMemberCode(event.target.value)}
          disabled={blocking || submitting}
          required
        />
      </div>

      <div className="public-checkin__field">
        <label htmlFor="public-attendance-type">Attendance type</label>
        <select
          id="public-attendance-type"
          name="attendance_type"
          value={attendanceType}
          onChange={(event) =>
            setAttendanceType(event.target.value as "" | AttendanceType)
          }
          disabled={blocking || submitting}
          required
        >
          <option value="" disabled>
            Select IN or OUT
          </option>
          <option value="in">IN</option>
          <option value="out">OUT</option>
        </select>
      </div>

      <button
        className="public-checkin__submit"
        type="submit"
        disabled={blocking || submitting || !memberCode.trim() || !attendanceType}
      >
        {submitting ? "Recording…" : "Submit"}
      </button>
    </form>
  );
}
