import { describe, expect, it } from "vitest";
import { PRODUCT } from "./catalog";
import { isValidTransition, normalizeOrderLines, normalizePaymentMethod } from "./order-service";

describe("order service rules", () => {
  it("normalizes and clamps valid cart lines while dropping unknown SKUs", () => {
    expect(
      normalizeOrderLines([
        { productId: PRODUCT.id, qty: 2 },
        { productId: PRODUCT.id, qty: 3 },
        { productId: "unknown-sku", qty: 5 },
        { productId: "cable-hdmi", qty: 150 },
      ]),
    ).toEqual([
      { productId: PRODUCT.id, qty: 5 },
      { productId: "cable-hdmi", qty: 99 },
    ]);
  });

  it("enforces valid order lifecycle transitions", () => {
    expect(isValidTransition("Confirmado", "Preparando")).toBe(true);
    expect(isValidTransition("Confirmado", "Cancelado")).toBe(true);
    expect(isValidTransition("Preparando", "Despachado")).toBe(true);
    expect(isValidTransition("Preparando", "Cancelado")).toBe(true);
    expect(isValidTransition("Despachado", "Entregado")).toBe(true);
    expect(isValidTransition("Despachado", "Cancelado")).toBe(false);
    expect(isValidTransition("Entregado", "Cancelado")).toBe(false);
    expect(isValidTransition("Cancelado", "Preparando")).toBe(false);
    expect(isValidTransition("Confirmado", "Entregado")).toBe(false);
  });

  it("defaults invalid payment methods safely to card", () => {
    expect(normalizePaymentMethod("transfer")).toBe("transfer");
    expect(normalizePaymentMethod("card")).toBe("card");
    expect(normalizePaymentMethod("crypto")).toBe("card");
  });
});
