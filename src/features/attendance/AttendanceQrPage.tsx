import { useEffect, useRef, useState } from "react";
import { Navigate } from "react-router-dom";
import QRCode from "qrcode";

import { useAuth } from "../auth/useAuth";
import { ApiClientError } from "../../services/apiClient";
import {
  fetchAttendanceQr,
  regenerateAttendanceQr,
} from "../../services/attendanceService";
import type { AttendanceQrPayload } from "../../types/attendance";
import { AttendanceTabs } from "./AttendanceTabs";

import "./AttendancePage.scss";

export function AttendanceQrPage() {
  const { profile } = useAuth();
  const gym = profile?.current_gym;
  const gymId = gym?.id;
  const isOwner = gym?.role === "GYM_OWNER";
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [payload, setPayload] = useState<AttendanceQrPayload | null>(null);
  const [loading, setLoading] = useState(Boolean(gymId));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function renderQr(url: string) {
    if (!canvasRef.current) return;
    await QRCode.toCanvas(canvasRef.current, url, {
      width: 280,
      margin: 1,
      color: { dark: "#062016", light: "#ffffff" },
    });
  }

  async function load(signal?: AbortSignal) {
    if (!gymId) return;
    const response = await fetchAttendanceQr(gymId, signal);
    if (signal?.aborted) return;
    setPayload(response.data);
    await renderQr(response.data.attendance_url);
  }

  useEffect(() => {
    if (!gymId || !isOwner) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    load(controller.signal)
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(
          err instanceof ApiClientError
            ? err.message
            : err instanceof Error
              ? err.message
              : "Unable to load QR code.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [gymId, isOwner]);

  if (!isOwner) {
    return <Navigate to="/attendance" replace />;
  }

  if (!gymId) {
    return (
      <section className="attendance">
        <h2>Attendance QR</h2>
        <p className="attendance__empty">No gym is selected.</p>
      </section>
    );
  }

  async function onCopy() {
    if (!payload?.attendance_url) return;
    try {
      await navigator.clipboard.writeText(payload.attendance_url);
      setMessage("Check-in link copied.");
    } catch {
      setError("Unable to copy link.");
    }
  }

  function onPrint() {
    window.print();
  }

  async function onRegenerate() {
    if (!gymId) return;
    const confirmed = window.confirm(
      "Regenerate the QR code? Printed QR codes will stop working immediately.",
    );
    if (!confirmed) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const response = await regenerateAttendanceQr(gymId);
      setPayload(response.data);
      await renderQr(response.data.attendance_url);
      setMessage("New QR code issued. Update any printed copies.");
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Unable to regenerate QR code.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="attendance">
      <AttendanceTabs isOwner={isOwner} />
      <h2>Attendance QR</h2>
      <p className="attendance__intro">
        Members scan this code to open the public check-in page for {gym?.name}.
      </p>
      {error && <p className="attendance__error">{error}</p>}
      {message && <p className="attendance__success">{message}</p>}
      {loading && <p className="attendance__muted">Loading…</p>}

      <div className="attendance__qr">
        <canvas ref={canvasRef} aria-label="Attendance QR code" />
        {payload && (
          <>
            <p className="attendance__qr-url">{payload.attendance_url}</p>
            <p className="attendance__muted" style={{ margin: 0 }}>
              Branch: {payload.branch_name} · Issued {payload.issued_at}
            </p>
          </>
        )}
        <div className="attendance__row-actions">
          <button type="button" className="attendance__button" onClick={onCopy} disabled={!payload}>
            Copy link
          </button>
          <button type="button" className="attendance__button attendance__button--ghost" onClick={onPrint}>
            Print
          </button>
          <button
            type="button"
            className="attendance__button attendance__button--danger"
            onClick={onRegenerate}
            disabled={busy}
          >
            {busy ? "Regenerating…" : "Regenerate"}
          </button>
        </div>
      </div>
    </section>
  );
}
