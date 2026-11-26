import { useState, type FormEvent } from "react";

import { isWithinManualBackdateWindow } from "../../lib/gymTime";
import { ApiClientError } from "../../services/apiClient";
import { editAttendance } from "../../services/attendanceService";
import type { AttendanceRecord, AttendanceType } from "../../types/attendance";

type Props = {
  gymId: string;
  record: AttendanceRecord;
  onClose: () => void;
  onSaved: (record: AttendanceRecord) => void;
};

function isoToDatetimeLocal(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function EditAttendanceDialog({ gymId, record, onClose, onSaved }: Props) {
  const [attendanceType, setAttendanceType] = useState<AttendanceType>(
    record.attendance_type === "out" ? "out" : "in",
  );
  const [punchedAtLocal, setPunchedAtLocal] = useState(isoToDatetimeLocal(record.punched_at));
  const [note, setNote] = useState(record.note ?? "");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!reason.trim()) {
      setError("A non-empty reason is required.");
      return;
    }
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

    setSubmitting(true);
    try {
      const response = await editAttendance(gymId, record.id, {
        attendance_type: attendanceType,
        punched_at: parsed.toISOString(),
        note: note.trim() || null,
        reason: reason.trim(),
      });
      onSaved(response.data);
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to edit attendance.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="attendance__dialog" role="dialog" aria-modal="true" aria-labelledby="edit-attendance-title">
      <form className="attendance__dialog-card" onSubmit={onSubmit}>
        <h3 id="edit-attendance-title">Edit attendance</h3>
        <p className="attendance__muted">
          {record.member_code} · {record.full_name}
        </p>
        {error && <p className="attendance__error">{error}</p>}

        <div className="attendance__field">
          <label htmlFor="edit-type">Attendance type</label>
          <select
            id="edit-type"
            value={attendanceType}
            onChange={(event) => setAttendanceType(event.target.value as AttendanceType)}
          >
            <option value="in">IN</option>
            <option value="out">OUT</option>
          </select>
        </div>

        <div className="attendance__field">
          <label htmlFor="edit-time">Punch time</label>
          <input
            id="edit-time"
            type="datetime-local"
            required
            value={punchedAtLocal}
            onChange={(event) => setPunchedAtLocal(event.target.value)}
          />
        </div>

        <div className="attendance__field">
          <label htmlFor="edit-note">Note</label>
          <input
            id="edit-note"
            maxLength={500}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </div>

        <div className="attendance__field">
          <label htmlFor="edit-reason">Reason</label>
          <input
            id="edit-reason"
            required
            maxLength={500}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
        </div>

        <div className="attendance__dialog-actions">
          <button type="button" className="attendance__button attendance__button--ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="attendance__submit" disabled={submitting}>
            {submitting ? "Saving…" : "Save changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
