import { describe, expect, it } from "vitest";
import { MAX_QTY, cartCount, cartReducer, cartSubtotal, clampQty, unitsLabel, type CartLine } from "./cart";

const HUB = "tp-link-uh6120c";

describe("clampQty", () => {
  it("keeps quantities between 1 and the maximum", () => {
    expect(clampQty(0)).toBe(1);
    expect(clampQty(-4)).toBe(1);
    expect(clampQty(150)).toBe(MAX_QTY);
  });

  it("drops decimals and recovers from invalid numbers", () => {
    expect(clampQty(2.7)).toBe(2);
    expect(clampQty(Number.NaN)).toBe(1);
  });
});

describe("cartReducer", () => {
  it("adds a new line with quantity 1", () => {
    expect(cartReducer([], { type: "add", productId: HUB })).toEqual([{ productId: HUB, qty: 1 }]);
  });

  it("adds to an existing line instead of duplicating it", () => {
    const lines: CartLine[] = [{ productId: HUB, qty: 2 }];
    expect(cartReducer(lines, { type: "add", productId: HUB })).toEqual([{ productId: HUB, qty: 3 }]);
    expect(cartReducer(lines, { type: "add", productId: HUB, qty: 4 })).toEqual([{ productId: HUB, qty: 6 }]);
  });

  it("never goes past the maximum when adding", () => {
    const lines: CartLine[] = [{ productId: HUB, qty: 99 }];
    expect(cartReducer(lines, { type: "add", productId: HUB })[0].qty).toBe(99);
  });

  it("ignores products that are not for sale", () => {
    expect(cartReducer([], { type: "add", productId: "producto-desconocido" })).toEqual([]);
  });

  it("sets, removes and clears lines", () => {
    const lines: CartLine[] = [{ productId: HUB, qty: 2 }];
    expect(cartReducer(lines, { type: "set", productId: HUB, qty: 5 })[0].qty).toBe(5);
    expect(cartReducer(lines, { type: "remove", productId: HUB })).toEqual([]);
    expect(cartReducer(lines, { type: "clear" })).toEqual([]);
  });

  it("sanitizes a stored cart on replace", () => {
    const stored = [
      { productId: HUB, qty: 500 },
      { productId: "unknown", qty: 1 },
    ];
    expect(cartReducer([], { type: "replace", lines: stored })).toEqual([{ productId: HUB, qty: 99 }]);
  });
});

describe("totals", () => {
  it("counts units and sums prices from the catalog", () => {
    const lines: CartLine[] = [{ productId: HUB, qty: 99 }];
    expect(cartCount(lines)).toBe(99);
    expect(cartSubtotal(lines)).toBe(3464010);
  });

  it("totals zero for an empty cart", () => {
    expect(cartCount([])).toBe(0);
    expect(cartSubtotal([])).toBe(0);
  });
});

describe("unitsLabel", () => {
  it("uses the singular only for one", () => {
    expect(unitsLabel(1)).toBe("1 unidad");
    expect(unitsLabel(0)).toBe("0 unidades");
    expect(unitsLabel(99)).toBe("99 unidades");
  });
});
