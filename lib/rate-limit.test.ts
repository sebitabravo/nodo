import { describe, expect, it } from "vitest";
import { checkRateLimit, resetRateLimit } from "./rate-limit";

describe("rate-limit", () => {
  it("allows requests within the window and blocks once limit is exceeded", () => {
    const key = "test-login-ip";
    resetRateLimit(key);
    const t0 = 1_700_000_000_000;

    expect(checkRateLimit(key, 3, 60_000, t0)).toMatchObject({ allowed: true, remaining: 2 });
    expect(checkRateLimit(key, 3, 60_000, t0 + 1000)).toMatchObject({ allowed: true, remaining: 1 });
    expect(checkRateLimit(key, 3, 60_000, t0 + 2000)).toMatchObject({ allowed: true, remaining: 0 });

    const blocked = checkRateLimit(key, 3, 60_000, t0 + 3000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(57);

    // After the window resets, requests are allowed again.
    expect(checkRateLimit(key, 3, 60_000, t0 + 61_000)).toMatchObject({ allowed: true, remaining: 2 });
    resetRateLimit(key);
  });
});
