const STORAGE_PREFIX = "jazba.dueSoon.reminded.v1";

export function dueSoonRemindedKey(userId?: string, gymId?: string): string {
  return `${STORAGE_PREFIX}:${userId ?? "anon"}:${gymId ?? "none"}`;
}

function readMap(key: string): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return {};
    const out: Record<string, string> = {};
    for (const [id, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof value === "string") out[id] = value;
    }
    return out;
  } catch {
    return {};
  }
}

export function readRemindedOn(key: string, membershipId: string): string | null {
  return readMap(key)[membershipId] ?? null;
}

export function markRemindedOn(key: string, membershipId: string, localDate: string): void {
  if (typeof window === "undefined") return;
  const next = { ...readMap(key), [membershipId]: localDate };
  try {
    window.localStorage.setItem(key, JSON.stringify(next));
  } catch {
    /* ignore quota / private mode */
  }
}

export function isRemindedToday(
  key: string,
  membershipId: string,
  today: string,
): boolean {
  return readRemindedOn(key, membershipId) === today;
}
