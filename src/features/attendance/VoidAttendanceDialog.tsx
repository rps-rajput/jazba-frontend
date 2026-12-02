import { useState, type FormEvent } from "react";

import { Modal } from "../../components/Modal";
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
    <Modal title="Void attendance" size="sm" onClose={onClose}>
      <form onSubmit={onSubmit}>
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

        <div className="attendance__actions">
          <button type="button" className="button button--secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="button button--danger" disabled={submitting}>
            {submitting ? "Voiding…" : "Void record"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
