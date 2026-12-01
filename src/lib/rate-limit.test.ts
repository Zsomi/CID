import { beforeEach, describe, expect, it } from "vitest";

import { checkRateLimit, resetRateLimit } from "@/lib/rate-limit";

describe("checkRateLimit", () => {
  beforeEach(() => {
    resetRateLimit();
  });

  it("az első kéréseket engedi, majd a limit után tilt", () => {
    const now = 1_000_000;

    expect(
      checkRateLimit("login:1.2.3.4", { limit: 2, windowMs: 60_000, now })
        .allowed,
    ).toBe(true);
    expect(
      checkRateLimit("login:1.2.3.4", { limit: 2, windowMs: 60_000, now })
        .allowed,
    ).toBe(true);

    const blocked = checkRateLimit("login:1.2.3.4", {
      limit: 2,
      windowMs: 60_000,
      now,
    });

    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterMs).toBe(60_000);
  });

  it("az ablak lejárta után újra enged", () => {
    const now = 1_000_000;

    checkRateLimit("key", { limit: 1, windowMs: 1_000, now });
    expect(
      checkRateLimit("key", { limit: 1, windowMs: 1_000, now }).allowed,
    ).toBe(false);
    expect(
      checkRateLimit("key", { limit: 1, windowMs: 1_000, now: now + 1_001 })
        .allowed,
    ).toBe(true);
  });

  it("a kulcsok egymástól függetlenek", () => {
    const now = 1_000_000;

    checkRateLimit("a", { limit: 1, windowMs: 1_000, now });
    expect(
      checkRateLimit("a", { limit: 1, windowMs: 1_000, now }).allowed,
    ).toBe(false);
    expect(
      checkRateLimit("b", { limit: 1, windowMs: 1_000, now }).allowed,
    ).toBe(true);
  });
});
