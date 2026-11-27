export type AttendanceShift = "morning" | "evening";

/** YYYY-MM-DD in the given IANA timezone. */
export function localDateInZone(timeZone: string, instant: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(instant);
}

/** First day of the current month (YYYY-MM-DD) in the given IANA timezone. */
export function monthStartInZone(timeZone: string, instant: Date = new Date()): string {
  return `${localDateInZone(timeZone, instant).slice(0, 8)}01`;
}

export function shiftForInstant(isoOrDate: string | Date, timeZone: string): AttendanceShift {
  const date = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    hourCycle: "h23",
  }).formatToParts(date);
  const hour = Number(parts.find((part) => part.type === "hour")?.value ?? "0");
  return hour < 12 ? "morning" : "evening";
}

export function formatTimeInZone(
  isoOrDate: string | Date,
  timeZone: string,
  options: Intl.DateTimeFormatOptions = {
    hour: "numeric",
    minute: "2-digit",
  },
): string {
  const date = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  return new Intl.DateTimeFormat("en-US", { timeZone, ...options }).format(date);
}

export function formatDateInZone(isoOrDate: string | Date, timeZone: string): string {
  return formatTimeInZone(isoOrDate, timeZone, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function titleShift(shift: string): string {
  if (shift === "morning") return "Morning";
  if (shift === "evening") return "Evening";
  return shift;
}

export function titleAttendanceType(type: string): string {
  if (type === "in") return "IN";
  if (type === "out") return "OUT";
  return type.toUpperCase();
}

export function formatPunchLabel(params: {
  shift: string;
  attendanceType: string;
  punchedAt: string;
  timeZone: string;
}): string {
  const when = formatTimeInZone(params.punchedAt, params.timeZone);
  return `${titleShift(params.shift)} ${titleAttendanceType(params.attendanceType)} at ${when}`;
}

/**
 * Offset clock: display time = deviceNow + (serverTime - deviceTimeAtSync).
 * Ignores a wrong device wall clock for relative display after sync.
 */
export function createServerOffsetClock(serverTimeIso: string, deviceNowMs: number = Date.now()) {
  const serverMs = new Date(serverTimeIso).getTime();
  const offsetMs = serverMs - deviceNowMs;
  return {
    offsetMs,
    now(deviceMs: number = Date.now()): Date {
      return new Date(deviceMs + offsetMs);
    },
  };
}

export function isWithinManualBackdateWindow(
  punchedAt: Date,
  now: Date = new Date(),
  backdateDays = 7,
  skewSeconds = 60,
): { ok: true } | { ok: false; reason: "future" | "too_old" } {
  const skewMs = skewSeconds * 1000;
  if (punchedAt.getTime() > now.getTime() + skewMs) {
    return { ok: false, reason: "future" };
  }
  const earliest = now.getTime() - backdateDays * 24 * 60 * 60 * 1000;
  if (punchedAt.getTime() < earliest) {
    return { ok: false, reason: "too_old" };
  }
  return { ok: true };
}
