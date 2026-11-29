import { describe, expect, it } from "vitest";
import { verdictEntry } from "./verdict-entry";

describe("verdictEntry", () => {
  it("reveals the first verdict after the empty prompt", () => {
    expect(verdictEntry(null, "air-13-m4")).toBe("reveal");
  });

  it("fades in a verdict that replaces another one", () => {
    expect(verdictEntry("air-13-m4", "mini-m4")).toBe("fadeIn");
  });

  it("does not animate when the selection is cleared or unchanged", () => {
    expect(verdictEntry("air-13-m4", null)).toBe("none");
    expect(verdictEntry("air-13-m4", "air-13-m4")).toBe("none");
    expect(verdictEntry(null, null)).toBe("none");
  });
});
