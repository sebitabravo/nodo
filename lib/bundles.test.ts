import { describe, expect, it } from "vitest";
import { bundleFor } from "./bundles";

describe("bundleFor", () => {
  it("returns the hand-assigned items for the hub when no Mac is selected", () => {
    expect(bundleFor("tp-link-uh6120c").map((i) => i.id)).toEqual(["soporte-aluminio"]);
  });

  it("keeps laptop-only items for a MacBook", () => {
    expect(bundleFor("tp-link-uh6120c", "air-m1").map((i) => i.id)).toEqual(["soporte-aluminio"]);
  });

  it("drops laptop-only items for a desktop Mac", () => {
    expect(bundleFor("tp-link-uh6120c", "mini-m4")).toEqual([]);
  });

  it("returns nothing for a product without rules", () => {
    expect(bundleFor("unknown-product")).toEqual([]);
  });

  it("ignores an unknown Mac id instead of hiding every item", () => {
    expect(bundleFor("tp-link-uh6120c", "air-m9")).toHaveLength(1);
  });
});
