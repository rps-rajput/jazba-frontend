import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { Modal } from "../../components/Modal";
import { authorizationErrorMessage } from "../auth/authorizationMessage";
import { useAuth } from "../auth/useAuth";
import { usePermission } from "../auth/usePermission";
import { formatTimeInZone, localDateInZone } from "../../lib/gymTime";
import { useIsPhone } from "../../lib/useIsPhone";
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
  const isPhone = useIsPhone();

  const [date, setDate] = useState(() => localDateInZone(timeZone));
  const [attendanceType, setAttendanceType] = useState<"" | AttendanceType>("");
  const [shift, setShift] = useState<"" | AttendanceShift>("");
  const [source, setSource] = useState<"" | AttendanceSource>("");
  const [status, setStatus] = useState<AttendanceListStatus>("valid");
  const [metrics, setMetrics] = useState<AttendanceMetrics | null>(null);
  const [items, setItems] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(Boolean(gymId));
  const [error, setError] = useState<string | null>(null);
  const [showPunch, setShowPunch] = useState(false);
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

      <header className="attendance__hero">
        <div className="attendance__hero-main">
          <h2>Attendance</h2>
          <p className="attendance__intro attendance__intro--tight">
            Daily punches for {gym?.name} · {timeZone}
          </p>
        </div>
        <div className="attendance__hero-actions">
          <div className="attendance__field attendance__field--date">
            <label htmlFor="att-date">Date</label>
            <input
              id="att-date"
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
          </div>
          {canRecord && (
            <button
              type="button"
              className="button"
              onClick={() => setShowPunch(true)}
            >
              Record punch
            </button>
          )}
        </div>
      </header>

      {error && <p className="attendance__error">{error}</p>}
      {loading && <p className="attendance__muted">Loading…</p>}

      {metrics && (
        <div className="attendance__summary">
          <div className="attendance__summary-highlights">
            <div className="attendance__stat attendance__stat--emphasis">
              <span className="attendance__metric-label">Inside now</span>
              <span className="attendance__metric-value">{metrics.currently_inside}</span>
            </div>
            <div className="attendance__stat">
              <span className="attendance__metric-label">Visitors</span>
              <span className="attendance__metric-value">{metrics.distinct_visitors}</span>
            </div>
            <div className="attendance__stat">
              <span className="attendance__metric-label">Punches</span>
              <span className="attendance__metric-value">{metrics.total_punches}</span>
            </div>
          </div>

          <div className="attendance__summary-shifts">
            <div className="attendance__shift-block">
              <p className="attendance__shift-label">Morning</p>
              <dl className="attendance__shift-kv">
                <div>
                  <dt>IN</dt>
                  <dd>{metrics.morning_in}</dd>
                </div>
                <div>
                  <dt>OUT</dt>
                  <dd>{metrics.morning_out}</dd>
                </div>
              </dl>
            </div>
            <div className="attendance__shift-block">
              <p className="attendance__shift-label">Evening</p>
              <dl className="attendance__shift-kv">
                <div>
                  <dt>IN</dt>
                  <dd>{metrics.evening_in}</dd>
                </div>
                <div>
                  <dt>OUT</dt>
                  <dd>{metrics.evening_out}</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      )}

      <div className="attendance__main">
        <div className="attendance__list-head">
          <h3 className="attendance__section-title">Punches</h3>
          <div className="attendance__filters attendance__filters--compact">
            <div className="attendance__field">
              <label htmlFor="att-type">Type</label>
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

        {!loading && items.length === 0 && (
          <p className="attendance__empty">No attendance records for these filters.</p>
        )}
        {items.length > 0 && (
          <>
          {isPhone && (
          <ul className="jazba-cards attendance__cards">
            {items.map((row) => {
              const type = String(row.attendance_type).toLowerCase();
              return (
                <li key={row.id} className="jazba-card">
                  <div className="jazba-card__title">
                    <Link className="attendance__link" to={`/members/${row.member_id}`}>
                      {row.full_name}
                    </Link>
                    <span
                      className={
                        type === "out"
                          ? "attendance__pill attendance__pill--out"
                          : "attendance__pill attendance__pill--in"
                      }
                    >
                      {type.toUpperCase()}
                    </span>
                  </div>
                  <div className="jazba-card__meta">
                    {row.member_code} · {row.shift} · {formatTimeInZone(row.punched_at, timeZone)}
                  </div>
                  <dl>
                    <div className="jazba-card__row">
                      <dt>Source</dt>
                      <dd>
                        {row.source}
                        {row.voided_at ? " · voided" : ""}
                      </dd>
                    </div>
                  </dl>
                  {(canEdit || isOwner) && !row.voided_at && (
                    <div className="jazba-card__actions">
                      {canEdit && (
                        <button
                          type="button"
                          className="button button--ghost button--sm"
                          onClick={() => setEditing(row)}
                        >
                          Edit
                        </button>
                      )}
                      {isOwner && (
                        <button
                          type="button"
                          className="attendance__void-link"
                          onClick={() => setVoiding(row)}
                        >
                          Void
                        </button>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          )}
          {!isPhone && (
          <div className="attendance__table-wrap jazba-desktop-table">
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
                {items.map((row) => {
                  const type = String(row.attendance_type).toLowerCase();
                  return (
                    <tr key={row.id}>
                      <td>
                        <Link className="attendance__link" to={`/members/${row.member_id}`}>
                          {row.member_code}
                        </Link>
                        <p className="attendance__member-name">{row.full_name}</p>
                      </td>
                      <td>
                        <span
                          className={
                            type === "out"
                              ? "attendance__pill attendance__pill--out"
                              : "attendance__pill attendance__pill--in"
                          }
                        >
                          {type.toUpperCase()}
                        </span>
                      </td>
                      <td className="attendance__cell-muted">{row.shift}</td>
                      <td className="attendance__cell-time">
                        {formatTimeInZone(row.punched_at, timeZone)}
                      </td>
                      <td className="attendance__cell-muted">
                        {row.source}
                        {row.voided_at ? " · voided" : ""}
                      </td>
                      <td>
                        <div className="attendance__row-actions">
                          {canEdit && !row.voided_at && (
                            <button
                              type="button"
                              className="button button--ghost button--sm"
                              onClick={() => setEditing(row)}
                            >
                              Edit
                            </button>
                          )}
                          {isOwner && !row.voided_at && (
                            <button
                              type="button"
                              className="attendance__void-link"
                              onClick={() => setVoiding(row)}
                            >
                              Void
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          )}
          </>
        )}
      </div>

      {showPunch && canRecord && (
        <Modal title="Record punch" size="md" onClose={() => setShowPunch(false)}>
          <ManualPunchForm
            gymId={gymId}
            embedded
            onCancel={() => setShowPunch(false)}
            onRecorded={() => {
              void reload().catch((err: unknown) => {
                setError(
                  authorizationErrorMessage(err, "Unable to refresh attendance."),
                );
              });
            }}
          />
        </Modal>
      )}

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
