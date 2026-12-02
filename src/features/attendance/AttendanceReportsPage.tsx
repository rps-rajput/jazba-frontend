import { useEffect, useState } from "react";

import { useAuth } from "../auth/useAuth";
import { localDateInZone } from "../../lib/gymTime";
import { ApiClientError } from "../../services/apiClient";
import { fetchAttendanceTrends } from "../../services/attendanceService";
import type { AttendanceTrendGranularity, AttendanceTrendsData } from "../../types/attendance";
import { AttendanceTabs } from "./AttendanceTabs";

import "./AttendancePage.scss";

function shiftDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function AttendanceReportsPage() {
  const { profile } = useAuth();
  const gym = profile?.current_gym;
  const gymId = gym?.id;
  const timeZone = gym?.timezone ?? "Asia/Kolkata";
  const isOwner = gym?.role === "GYM_OWNER";
  const today = localDateInZone(timeZone);

  const [from, setFrom] = useState(() => shiftDays(today, -29));
  const [to, setTo] = useState(today);
  const [granularity, setGranularity] = useState<AttendanceTrendGranularity>("day");
  const [data, setData] = useState<AttendanceTrendsData | null>(null);
  const [loading, setLoading] = useState(Boolean(gymId));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!gymId) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    fetchAttendanceTrends(
      gymId,
      { from, to, granularity },
      controller.signal,
    )
      .then((response) => setData(response.data))
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(
          err instanceof ApiClientError
            ? err.message
            : err instanceof Error
              ? err.message
              : "Unable to load trends.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [gymId, from, to, granularity]);

  if (!gymId) {
    return (
      <section className="attendance">
        <h2>Attendance reports</h2>
        <p className="attendance__empty">No gym is selected.</p>
      </section>
    );
  }

  return (
    <section className="attendance">
      <AttendanceTabs isOwner={isOwner} />
      <h2>Attendance reports</h2>
      <p className="attendance__intro">Trends by day, week, or month for {gym?.name}.</p>
      {error && <p className="attendance__error">{error}</p>}

      <div className="attendance__filters">
        <div className="attendance__field">
          <label htmlFor="trend-from">From</label>
          <input
            id="trend-from"
            type="date"
            value={from}
            onChange={(event) => setFrom(event.target.value)}
          />
        </div>
        <div className="attendance__field">
          <label htmlFor="trend-to">To</label>
          <input
            id="trend-to"
            type="date"
            value={to}
            onChange={(event) => setTo(event.target.value)}
          />
        </div>
        <div className="attendance__field">
          <label htmlFor="trend-granularity">Granularity</label>
          <select
            id="trend-granularity"
            value={granularity}
            onChange={(event) =>
              setGranularity(event.target.value as AttendanceTrendGranularity)
            }
          >
            <option value="day">Day</option>
            <option value="week">Week</option>
            <option value="month">Month</option>
          </select>
        </div>
      </div>

      {loading && <p className="attendance__muted">Loading…</p>}
      {!loading && data && data.buckets.length === 0 && (
        <p className="attendance__empty">No punches in this range.</p>
      )}
      {!loading && data && data.buckets.length > 0 && (
        <div className="attendance__table-wrap">
          <table className="attendance__table">
            <thead>
              <tr>
                <th>Period start</th>
                <th>Punches</th>
                <th>Distinct visitors</th>
                <th>Visits</th>
              </tr>
            </thead>
            <tbody>
              {data.buckets.map((bucket) => (
                <tr key={bucket.period_start}>
                  <td>{bucket.period_start}</td>
                  <td>{bucket.total_punches}</td>
                  <td>{bucket.distinct_visitors}</td>
                  <td>{bucket.visits}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
