/**
 * Duty-idő számítások. A duty hosszát mindig a szerver által rögzített
 * `startedAt`/`endedAt` alapján számoljuk, soha nem a kliens órájából.
 */

export const APP_TIME_ZONE = "Europe/Budapest";
export const HOUR_MS = 60 * 60 * 1000;
export const DAY_MS = 24 * HOUR_MS;

export type DutySessionLike = {
  id: string;
  characterId: string;
  startedAt: Date | string;
  endedAt: Date | string | null;
};

export function toDate(value: Date | string): Date {
  return value instanceof Date ? value : new Date(value);
}

/**
 * Egyetlen szerveroldali időlekérés a render során. A React purity szabálya
 * miatt a komponensekben nem hívunk közvetlenül `Date.now`-t.
 */
export function currentTime(): Date {
  return new Date();
}

export function isOpenSession(session: DutySessionLike): boolean {
  return session.endedAt === null;
}

export function findActiveSession<T extends DutySessionLike>(
  sessions: readonly T[],
): T | null {
  return sessions.find(isOpenSession) ?? null;
}

export function elapsedMs(
  startedAt: Date | string,
  now: Date = new Date(),
): number {
  return Math.max(0, now.getTime() - toDate(startedAt).getTime());
}

export function formatDurationHms(ms: number): string {
  const totalSeconds = Math.floor(Math.max(0, ms) / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds]
    .map((part) => String(part).padStart(2, "0"))
    .join(":");
}

export function formatDurationHuman(ms: number): string {
  const totalSeconds = Math.floor(Math.max(0, ms) / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${hours}ó ${minutes}p ${seconds}mp`;
}

export function formatDateTimeHu(value: Date | string): string {
  return new Intl.DateTimeFormat("hu-HU", {
    timeZone: APP_TIME_ZONE,
    dateStyle: "short",
    timeStyle: "short",
  }).format(toDate(value));
}

export function formatTimeHu(value: Date | string): string {
  return new Intl.DateTimeFormat("hu-HU", {
    timeZone: APP_TIME_ZONE,
    timeStyle: "short",
  }).format(toDate(value));
}

export type DutyTotals = {
  last7DaysMs: number;
  last30DaysMs: number;
  totalMs: number;
};

/**
 * A régi rendszer logikája szerint a beszámítás referenciaideje a session
 * vége, nyitott sessionnél a kezdete.
 */
export function computeDutyTotals(
  sessions: readonly DutySessionLike[],
  now: Date = new Date(),
): DutyTotals {
  const nowMs = now.getTime();
  const sevenDaysAgo = nowMs - 7 * DAY_MS;
  const thirtyDaysAgo = nowMs - 30 * DAY_MS;

  let last7DaysMs = 0;
  let last30DaysMs = 0;
  let totalMs = 0;

  for (const session of sessions) {
    const endMs = session.endedAt ? toDate(session.endedAt).getTime() : nowMs;
    const startMs = toDate(session.startedAt).getTime();
    const durationMs = Math.max(0, endMs - startMs);
    const referenceMs = session.endedAt
      ? toDate(session.endedAt).getTime()
      : startMs;

    totalMs += durationMs;
    if (referenceMs >= sevenDaysAgo) last7DaysMs += durationMs;
    if (referenceMs >= thirtyDaysAgo) last30DaysMs += durationMs;
  }

  return { last7DaysMs, last30DaysMs, totalMs };
}
