import { useState, type FormEvent } from "react";

import { ApiClientError } from "../../services/apiClient";
import { voidAttendance } from "../../services/attendanceService";
import type { AttendanceRecord } from "../../types/attendance";

type Props = {
  gymId: string;
  record: AttendanceRecord;
  onClose: () => void;
  onVoided: (record: AttendanceRecord) => void;
};

export function VoidAttendanceDialog({ gymId, record, onClose, onVoided }: Props) {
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
    setSubmitting(true);
    try {
      const response = await voidAttendance(gymId, record.id, { reason: reason.trim() });
      onVoided(response.data);
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to void attendance.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="attendance__dialog" role="dialog" aria-modal="true" aria-labelledby="void-attendance-title">
      <form className="attendance__dialog-card" onSubmit={onSubmit}>
        <h3 id="void-attendance-title">Void attendance</h3>
        <p className="attendance__muted">
          {record.member_code} · {record.shift} {String(record.attendance_type).toUpperCase()}
        </p>
        {error && <p className="attendance__error">{error}</p>}

        <div className="attendance__field">
          <label htmlFor="void-reason">Reason</label>
          <input
            id="void-reason"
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
            {submitting ? "Voiding…" : "Void record"}
          </button>
        </div>
      </form>
    </div>
  );
}
