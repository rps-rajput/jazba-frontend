import { useEffect, useState, type FormEvent } from "react";

import { isWithinManualBackdateWindow } from "../../lib/gymTime";
import { ApiClientError } from "../../services/apiClient";
import { createManualAttendance } from "../../services/attendanceService";
import { listMembers } from "../../services/memberService";
import type { AttendanceType, ManualPunchResult } from "../../types/attendance";
import type { Member } from "../../types/members";

type Props = {
  gymId: string;
  onRecorded: (result: ManualPunchResult) => void;
  onCancel?: () => void;
  /** Flatten card chrome when rendered inside Modal. */
  embedded?: boolean;
};

function datetimeLocalToIso(value: string): string {
  return new Date(value).toISOString();
}

export function ManualPunchForm({ gymId, onRecorded, onCancel, embedded = false }: Props) {
  const [members, setMembers] = useState<Member[]>([]);
  const [memberId, setMemberId] = useState("");
  const [attendanceType, setAttendanceType] = useState<"" | AttendanceType>("");
  const [punchedAtLocal, setPunchedAtLocal] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    listMembers(gymId, { pageSize: 100 }, controller.signal)
      .then((response) => setMembers(response.data.items))
      .catch(() => {
        if (!controller.signal.aborted) setMembers([]);
      });
    return () => controller.abort();
  }, [gymId]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    if (!memberId || !attendanceType) {
      setError("Select a member and attendance type.");
      return;
    }

    let punchedAt: string | undefined;
    if (punchedAtLocal.trim()) {
      const parsed = new Date(punchedAtLocal);
      if (Number.isNaN(parsed.getTime())) {
        setError("Invalid punch time.");
        return;
      }
      const windowCheck = isWithinManualBackdateWindow(parsed);
      if (!windowCheck.ok) {
        setError(
          windowCheck.reason === "future"
            ? "Punch time cannot be in the future."
            : "Punch time cannot be older than 7 days.",
        );
        return;
      }
      punchedAt = datetimeLocalToIso(punchedAtLocal);
    }

    setSubmitting(true);
    try {
      const response = await createManualAttendance(gymId, {
        member_id: memberId,
        attendance_type: attendanceType,
        punched_at: punchedAt ?? null,
        note: note.trim() || null,
      });
      onRecorded(response.data);
      setMessage(
        response.data.result === "duplicate"
          ? "Already recorded for this shift slot."
          : "Attendance recorded.",
      );
      setNote("");
      setPunchedAtLocal("");
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to record attendance.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      className={`attendance__form${embedded ? " attendance__form--embedded" : ""}`}
      onSubmit={onSubmit}
    >
      {!embedded && (
        <div className="attendance__form-head">
          <h3>Record punch</h3>
          <p className="attendance__form-hint">
            Manual IN/OUT for counter use. Optional time within last 7 days.
          </p>
        </div>
      )}
      {embedded && (
        <p className="attendance__form-hint attendance__form-hint--modal">
          Manual IN/OUT for counter use. Optional time within last 7 days.
        </p>
      )}
      {error && <p className="attendance__error">{error}</p>}
      {message && <p className="attendance__success">{message}</p>}

      <div className="attendance__field">
        <label htmlFor="manual-member">Member</label>
        <select
          id="manual-member"
          required
          value={memberId}
          onChange={(event) => setMemberId(event.target.value)}
        >
          <option value="">Select member</option>
          {members.map((member) => (
            <option key={member.id} value={member.id}>
              {member.member_code} · {member.full_name}
            </option>
          ))}
        </select>
      </div>

      <div className="attendance__form-row">
        <div className="attendance__field">
          <label htmlFor="manual-type">Attendance type</label>
          <select
            id="manual-type"
            required
            value={attendanceType}
            onChange={(event) => setAttendanceType(event.target.value as "" | AttendanceType)}
          >
            <option value="" disabled>
              Select IN or OUT
            </option>
            <option value="in">IN</option>
            <option value="out">OUT</option>
          </select>
        </div>

        <div className="attendance__field">
          <label htmlFor="manual-time">Punch time (optional, last 7 days)</label>
          <input
            id="manual-time"
            type="datetime-local"
            value={punchedAtLocal}
            onChange={(event) => setPunchedAtLocal(event.target.value)}
          />
        </div>
      </div>

      <div className="attendance__field">
        <label htmlFor="manual-note">Note</label>
        <input
          id="manual-note"
          maxLength={500}
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      </div>

      <div className={`attendance__actions${embedded ? "" : " attendance__actions--stack"}`}>
        {onCancel && (
          <button type="button" className="button button--secondary" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button className="button" type="submit" disabled={submitting}>
          {submitting ? "Recording…" : "Record punch"}
        </button>
      </div>
    </form>
  );
}
