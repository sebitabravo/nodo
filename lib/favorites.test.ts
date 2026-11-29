import { describe, expect, it } from "vitest";
import { PRODUCT } from "./catalog";
import { parseFavorites, toggleFavoriteId } from "./favorites";

describe("favorites", () => {
  it("parses valid catalog product ids and removes unknown or duplicate entries", () => {
    expect(parseFavorites(JSON.stringify([PRODUCT.id, "inexistente", PRODUCT.id, "cable-hdmi"]))).toEqual([
      PRODUCT.id,
      "cable-hdmi",
    ]);
    expect(parseFavorites("not json")).toEqual([]);
  });

  it("toggles favorites cleanly and ignores unknown product ids", () => {
    const added = toggleFavoriteId([], PRODUCT.id);
    expect(added).toEqual([PRODUCT.id]);
    expect(toggleFavoriteId(added, "unknown")).toEqual([PRODUCT.id]);
    expect(toggleFavoriteId(added, PRODUCT.id)).toEqual([]);
  });
});
