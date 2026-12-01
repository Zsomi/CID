import { describe, expect, it } from "vitest";

import {
  computeDutyTotals,
  DAY_MS,
  elapsedMs,
  findActiveSession,
  formatDurationHms,
  formatDurationHuman,
  isOpenSession,
  type DutySessionLike,
} from "@/lib/duty";

const NOW = new Date("2026-12-01T12:00:00.000Z");

function session(
  id: string,
  startedAtMs: number,
  endedAtMs: number | null,
  characterId = "char-1",
): DutySessionLike {
  return {
    id,
    characterId,
    startedAt: new Date(startedAtMs),
    endedAt: endedAtMs === null ? null : new Date(endedAtMs),
  };
}

describe("formatDurationHms", () => {
  it("óra:perc:másodperc formátumot ad", () => {
    expect(formatDurationHms(0)).toBe("00:00:00");
    expect(formatDurationHms(3_661_000)).toBe("01:01:01");
    expect(formatDurationHms(86_399_000)).toBe("23:59:59");
  });

  it("negatív értéket nulláz", () => {
    expect(formatDurationHms(-5_000)).toBe("00:00:00");
  });
});

describe("formatDurationHuman", () => {
  it("magyar rövidítéseket használ", () => {
    expect(formatDurationHuman(90_061_000)).toBe("25ó 1p 1mp");
  });
});

describe("elapsedMs", () => {
  it("a szerver startedAt értékéből számol", () => {
    expect(elapsedMs(new Date(NOW.getTime() - 60_000), NOW)).toBe(60_000);
  });

  it("jövőbeli kezdést nulláz", () => {
    expect(elapsedMs(new Date(NOW.getTime() + 60_000), NOW)).toBe(0);
  });
});

describe("findActiveSession", () => {
  it("csak a nyitott sessiont találja meg", () => {
    const closed = session("a", NOW.getTime() - 10_000, NOW.getTime());
    const open = session("b", NOW.getTime() - 5_000, null);
    expect(isOpenSession(closed)).toBe(false);
    expect(findActiveSession([closed, open])?.id).toBe("b");
    expect(findActiveSession([closed])).toBeNull();
  });
});

describe("computeDutyTotals", () => {
  it("7 és 30 napos, valamint teljes összeget számol", () => {
    const totals = computeDutyTotals(
      [
        session(
          "ma",
          NOW.getTime() - DAY_MS,
          NOW.getTime() - DAY_MS + 3_600_000,
        ),
        session(
          "10-nap",
          NOW.getTime() - 10 * DAY_MS,
          NOW.getTime() - 10 * DAY_MS + 7_200_000,
        ),
        session(
          "40-nap",
          NOW.getTime() - 40 * DAY_MS,
          NOW.getTime() - 40 * DAY_MS + 14_400_000,
        ),
      ],
      NOW,
    );

    expect(totals.last7DaysMs).toBe(3_600_000);
    expect(totals.last30DaysMs).toBe(3_600_000 + 7_200_000);
    expect(totals.totalMs).toBe(3_600_000 + 7_200_000 + 14_400_000);
  });

  it("a nyitott sessiont a jelenlegi időig számolja", () => {
    const totals = computeDutyTotals(
      [session("open", NOW.getTime() - 3_600_000, null)],
      NOW,
    );
    expect(totals.last7DaysMs).toBe(3_600_000);
    expect(totals.totalMs).toBe(3_600_000);
  });
});
