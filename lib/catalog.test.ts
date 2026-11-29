import { describe, expect, it } from "vitest";
import { PORTS, formatCLP, productHref } from "./catalog";

describe("formatCLP", () => {
  it("formats the hub price with the Chilean thousands separator", () => {
    expect(formatCLP(34990)).toBe("$34.990");
  });
});

describe("PORTS", () => {
  it("gives every port a use, a limit and a source", () => {
    for (const port of PORTS) {
      expect(port.use).not.toBe("");
      expect(port.limit).not.toBe("");
      expect(port.source).toBeDefined();
    }
  });
});

describe("productHref", () => {
  it("links to the product page with the chosen Mac", () => {
    expect(productHref("air-13-m2")).toBe("/productos/tp-link-uh6120c?mac=air-13-m2");
  });

  it("links to the plain product page without a Mac", () => {
    expect(productHref()).toBe("/productos/tp-link-uh6120c");
  });
});
