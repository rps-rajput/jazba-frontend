import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { authorizationErrorMessage } from "../auth/authorizationMessage";
import { useAuth } from "../auth/useAuth";
import { usePermission } from "../auth/usePermission";
import { formatTimeInZone, localDateInZone } from "../../lib/gymTime";
import { listAttendance } from "../../services/attendanceService";
import { fetchAttendanceMetrics } from "../../services/metricsService";
import type {
  AttendanceListStatus,
  AttendanceMetrics,
  AttendanceRecord,
  AttendanceShift,
  AttendanceSource,
  AttendanceType,
} from "../../types/attendance";
import { AttendanceTabs } from "./AttendanceTabs";
import { EditAttendanceDialog } from "./EditAttendanceDialog";
import { ManualPunchForm } from "./ManualPunchForm";
import { VoidAttendanceDialog } from "./VoidAttendanceDialog";

import "./AttendancePage.scss";

export function AttendancePage() {
  const { profile } = useAuth();
  const gym = profile?.current_gym;
  const gymId = gym?.id;
  const timeZone = gym?.timezone ?? "Asia/Kolkata";
  const isOwner = gym?.role === "GYM_OWNER";
  const canRecord = usePermission("attendance.record");
  const canEdit = usePermission("attendance.edit");

  const [date, setDate] = useState(() => localDateInZone(timeZone));
  const [attendanceType, setAttendanceType] = useState<"" | AttendanceType>("");
  const [shift, setShift] = useState<"" | AttendanceShift>("");
  const [source, setSource] = useState<"" | AttendanceSource>("");
  const [status, setStatus] = useState<AttendanceListStatus>("valid");
  const [metrics, setMetrics] = useState<AttendanceMetrics | null>(null);
  const [items, setItems] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(Boolean(gymId));
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<AttendanceRecord | null>(null);
  const [voiding, setVoiding] = useState<AttendanceRecord | null>(null);

  function reload(signal?: AbortSignal) {
    if (!gymId) return Promise.resolve();
    return Promise.all([
      fetchAttendanceMetrics(gymId, { date }, signal).then((response) =>
        setMetrics(response.data),
      ),
      listAttendance(
        gymId,
        {
          date,
          attendanceType,
          shift,
          source,
          status,
          pageSize: 50,
        },
        signal,
      ).then((response) => setItems(response.data.items)),
    ]);
  }

  useEffect(() => {
    if (!gymId) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    reload(controller.signal)
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(authorizationErrorMessage(err, "Unable to load attendance."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [gymId, date, attendanceType, shift, source, status]);

  if (!gymId) {
    return (
      <section className="attendance">
        <h2>Attendance</h2>
        <p className="attendance__empty">No gym is selected.</p>
      </section>
    );
  }

  return (
    <section className="attendance">
      <AttendanceTabs isOwner={isOwner} />
      <h2>Attendance</h2>
      <p className="attendance__intro">
        Daily punches for {gym?.name}. Times shown in {timeZone}.
      </p>
      {error && <p className="attendance__error">{error}</p>}
      {loading && <p className="attendance__muted">Loading…</p>}

      {metrics && (
        <div className="attendance__metrics">
          <div className="attendance__metric">
            <span className="attendance__metric-label">Morning IN</span>
            <span className="attendance__metric-value">{metrics.morning_in}</span>
          </div>
          <div className="attendance__metric">
            <span className="attendance__metric-label">Morning OUT</span>
            <span className="attendance__metric-value">{metrics.morning_out}</span>
          </div>
          <div className="attendance__metric">
            <span className="attendance__metric-label">Evening IN</span>
            <span className="attendance__metric-value">{metrics.evening_in}</span>
          </div>
          <div className="attendance__metric">
            <span className="attendance__metric-label">Evening OUT</span>
            <span className="attendance__metric-value">{metrics.evening_out}</span>
          </div>
          <div className="attendance__metric">
            <span className="attendance__metric-label">Distinct visitors</span>
            <span className="attendance__metric-value">{metrics.distinct_visitors}</span>
          </div>
          <div className="attendance__metric">
            <span className="attendance__metric-label">Currently inside</span>
            <span className="attendance__metric-value">{metrics.currently_inside}</span>
          </div>
          <div className="attendance__metric">
            <span className="attendance__metric-label">Total punches</span>
            <span className="attendance__metric-value">{metrics.total_punches}</span>
          </div>
        </div>
      )}

      <div className="attendance__toolbar">
        <div className="attendance__filters">
          <div className="attendance__field">
            <label htmlFor="att-date">Date</label>
            <input
              id="att-date"
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
          </div>
          <div className="attendance__field">
            <label htmlFor="att-type">IN / OUT</label>
            <select
              id="att-type"
              value={attendanceType}
              onChange={(event) => setAttendanceType(event.target.value as "" | AttendanceType)}
            >
              <option value="">All</option>
              <option value="in">IN</option>
              <option value="out">OUT</option>
            </select>
          </div>
          <div className="attendance__field">
            <label htmlFor="att-shift">Shift</label>
            <select
              id="att-shift"
              value={shift}
              onChange={(event) => setShift(event.target.value as "" | AttendanceShift)}
            >
              <option value="">All</option>
              <option value="morning">Morning</option>
              <option value="evening">Evening</option>
            </select>
          </div>
          <div className="attendance__field">
            <label htmlFor="att-source">Source</label>
            <select
              id="att-source"
              value={source}
              onChange={(event) => setSource(event.target.value as "" | AttendanceSource)}
            >
              <option value="">All</option>
              <option value="qr">QR</option>
              <option value="manual">Manual</option>
            </select>
          </div>
          <div className="attendance__field">
            <label htmlFor="att-status">Status</label>
            <select
              id="att-status"
              value={status}
              onChange={(event) => setStatus(event.target.value as AttendanceListStatus)}
            >
              <option value="valid">Valid</option>
              <option value="voided">Voided</option>
              <option value="all">All</option>
            </select>
          </div>
        </div>
      </div>

      <div className="attendance__layout">
        <div>
          {!loading && items.length === 0 && (
            <p className="attendance__empty">No attendance records for these filters.</p>
          )}
          {items.length > 0 && (
            <table className="attendance__table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Type</th>
                  <th>Shift</th>
                  <th>Time</th>
                  <th>Source</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <Link className="attendance__button attendance__button--ghost" to={`/members/${row.member_id}`}>
                        {row.member_code}
                      </Link>
                      <div className="attendance__muted" style={{ margin: 0 }}>
                        {row.full_name}
                      </div>
                    </td>
                    <td>{String(row.attendance_type).toUpperCase()}</td>
                    <td>{row.shift}</td>
                    <td>{formatTimeInZone(row.punched_at, timeZone)}</td>
                    <td>
                      {row.source}
                      {row.voided_at ? " · voided" : ""}
                    </td>
                    <td>
                      <div className="attendance__row-actions">
                        {canEdit && !row.voided_at && (
                          <button
                            type="button"
                            className="attendance__button attendance__button--ghost"
                            onClick={() => setEditing(row)}
                          >
                            Edit
                          </button>
                        )}
                        {isOwner && !row.voided_at && (
                          <button
                            type="button"
                            className="attendance__button attendance__button--danger"
                            onClick={() => setVoiding(row)}
                          >
                            Void
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {canRecord && (
          <ManualPunchForm
            gymId={gymId}
            onRecorded={() => {
              void reload().catch((err: unknown) => {
                setError(
                  authorizationErrorMessage(err, "Unable to refresh attendance."),
                );
              });
            }}
          />
        )}
      </div>

      {editing && canEdit && (
        <EditAttendanceDialog
          gymId={gymId}
          record={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            void reload();
          }}
        />
      )}
      {voiding && isOwner && (
        <VoidAttendanceDialog
          gymId={gymId}
          record={voiding}
          onClose={() => setVoiding(null)}
          onVoided={() => {
            void reload();
          }}
        />
      )}
    </section>
  );
}
