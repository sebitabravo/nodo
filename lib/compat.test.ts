import { describe, expect, it } from "vitest";
import {
  evidenceText,
  findRow,
  groupByFamily,
  isLaptop,
  matchesQuery,
  rowLabel,
  summarize,
  verdictFor,
  type CompatRow,
} from "./compat";

const ok = { text: "x", status: "ok" as const };

function row(overrides: Partial<CompatRow> = {}): CompatRow {
  return {
    id: "air-13-m4",
    family: "MacBook Air",
    model: "MacBook Air 13 pulgadas (2025)",
    chip: "M4",
    videoMax: ok,
    monitors: ok,
    charging: ok,
    ethernet: ok,
    evidence: { kind: "spec", sources: [{ label: "Apple", url: "https://support.apple.com" }], consulted: "28 nov 2026" },
    ...overrides,
  };
}

describe("verdictFor", () => {
  it("says it works when every field is confirmed", () => {
    expect(verdictFor(row())).toBe("works");
  });

  it("says it works with limits when any field has a condition", () => {
    expect(verdictFor(row({ monitors: { text: "2 solo con la tapa cerrada", status: "limit" } }))).toBe("limits");
  });

  it("treats not-applicable fields as neutral", () => {
    expect(verdictFor(row({ charging: { text: "No aplica", status: "na" } }))).toBe("works");
  });

  it("refuses to claim anything without evidence", () => {
    expect(verdictFor(row({ evidence: { kind: "pending" } }))).toBe("unverified");
  });

  it("refuses to claim anything while a field is pending", () => {
    expect(verdictFor(row({ charging: { text: "Pendiente", status: "pending" } }))).toBe("unverified");
  });
});

describe("evidenceText", () => {
  it("credits our own test with its date", () => {
    expect(evidenceText({ kind: "tested", date: "3 dic 2026" })).toBe("Probado por nosotros (3 dic 2026)");
  });

  it("names the spec sheet and the date it was consulted", () => {
    expect(evidenceText({ kind: "spec", sources: [], consulted: "28 nov 2026" })).toBe(
      "Según ficha (consultada el 28 nov 2026)",
    );
  });

  it("marks rows without evidence as pending", () => {
    expect(evidenceText({ kind: "pending" })).toContain("Pendiente");
  });
});

describe("rowLabel", () => {
  it("joins model and chip", () => {
    expect(rowLabel(row())).toBe("MacBook Air 13 pulgadas (2025) · M4");
  });
});

describe("findRow", () => {
  const rows = [row(), row({ id: "mini-m4", family: "Mac mini" })];

  it("finds a row by id", () => {
    expect(findRow(rows, "mini-m4")?.family).toBe("Mac mini");
  });

  it("returns undefined for an unknown, empty or missing id", () => {
    expect(findRow(rows, "air-m9")).toBeUndefined();
    expect(findRow(rows, "")).toBeUndefined();
    expect(findRow(rows, null)).toBeUndefined();
  });
});

describe("groupByFamily", () => {
  it("keeps family order and drops empty families", () => {
    const groups = groupByFamily([row({ id: "mini", family: "Mac mini" }), row()]);
    expect(groups.map((g) => g.family)).toEqual(["MacBook Air", "Mac mini"]);
  });
});

describe("matchesQuery", () => {
  const label = "MacBook Air 13 pulgadas (2022) · M2";

  it("matches when every word of the query appears, in any order", () => {
    expect(matchesQuery(label, "air m2")).toBe(true);
    expect(matchesQuery(label, "M2 13")).toBe(true);
  });

  it("ignores case and accents", () => {
    expect(matchesQuery("iMac 24 pulgadas, dos puertos (2024) · M4", "IMAC DOS PUÉRTOS")).toBe(true);
  });

  it("rejects a query with a word that is not in the label", () => {
    expect(matchesQuery(label, "air m3")).toBe(false);
  });

  it("matches everything for an empty query", () => {
    expect(matchesQuery(label, "  ")).toBe(true);
  });
});

describe("summarize", () => {
  it("counts rows with limits and unverified rows", () => {
    const rows = [
      row(),
      row({ id: "b", monitors: { text: "x", status: "limit" } }),
      row({ id: "c", evidence: { kind: "pending" } }),
    ];
    expect(summarize(rows)).toEqual({ total: 3, limits: 1, unverified: 1 });
  });
});

describe("isLaptop", () => {
  it("treats MacBooks as laptops and desktops as not", () => {
    expect(isLaptop(row())).toBe(true);
    expect(isLaptop(row({ family: "Mac mini" }))).toBe(false);
  });
});
