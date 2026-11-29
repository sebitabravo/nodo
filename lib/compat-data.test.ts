import { describe, expect, it } from "vitest";
import { isLaptop, verdictFor } from "./compat";
import { COMPAT_ROWS } from "./compat-data";

const byId = (id: string) => COMPAT_ROWS.find((row) => row.id === id)!;

describe("COMPAT_ROWS", () => {
  it("uses unique ids", () => {
    const ids = COMPAT_ROWS.map((row) => row.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("backs every row with an Apple spec page and the TP-Link datasheet", () => {
    for (const row of COMPAT_ROWS) {
      expect(row.evidence.kind).toBe("spec");
      if (row.evidence.kind !== "spec") continue;
      const urls = row.evidence.sources.map((s) => s.url);
      expect(urls.some((u) => u.startsWith("https://support.apple.com/"))).toBe(true);
      expect(urls.some((u) => u.includes("tp-link.com"))).toBe(true);
    }
  });

  it("claims no row as tested by NODO yet", () => {
    expect(COMPAT_ROWS.some((row) => row.evidence.kind === "tested")).toBe(false);
  });

  it("flags slower charging on the 16-inch MacBook Pro, whose 140 W adapter exceeds the hub", () => {
    for (const id of ["pro-16-m4-pro", "pro-16-m4-max", "pro-16-m5-pro", "pro-16-m5-max"]) {
      expect(byId(id).charging.status).toBe("limit");
      expect(verdictFor(byId(id))).toBe("limits");
    }
  });

  it("flags the lid-closed condition for a second display on the M3 MacBook Air", () => {
    expect(byId("air-13-m3").monitors.status).toBe("limit");
    expect(byId("air-15-m3").monitors.status).toBe("limit");
  });

  it("marks charging as not applicable on desktops and keeps their verdict clean", () => {
    for (const row of COMPAT_ROWS.filter((r) => !isLaptop(r))) {
      expect(row.charging.status).toBe("na");
      expect(verdictFor(row)).toBe("works");
    }
  });

  it("has no pending field, so no row is unverified", () => {
    expect(COMPAT_ROWS.filter((row) => verdictFor(row) === "unverified")).toEqual([]);
  });
});
