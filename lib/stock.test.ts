import { describe, expect, it } from "vitest";
import { STOCK, stockMessage } from "./stock";

describe("stockMessage", () => {
  it("reports units and the check date when the guard confirms stock", () => {
    const message = stockMessage({ status: "available", units: 3, checkedAt: "2 dic 2026" });
    expect(message.tone).toBe("ok");
    expect(message.text).toContain("3 unidades");
    expect(message.text).toContain("2 dic 2026");
  });

  it("uses the singular for one unit", () => {
    expect(stockMessage({ status: "available", units: 1, checkedAt: "2 dic 2026" }).text).toContain("1 unidad ");
  });

  it("says plainly when there is no confirmed stock", () => {
    const message = stockMessage({ status: "unavailable", checkedAt: "2 dic 2026" });
    expect(message.tone).toBe("limit");
    expect(message.text).toContain("Sin stock confirmado");
  });

  it("marks stock as pending while the guard is not connected", () => {
    expect(stockMessage({ status: "unknown" }).tone).toBe("pending");
  });

  it("never uses urgency wording", () => {
    const texts = [
      stockMessage({ status: "available", units: 1, checkedAt: "x" }).text,
      stockMessage({ status: "unavailable", checkedAt: "x" }).text,
      stockMessage({ status: "unknown" }).text,
    ].join(" ");
    expect(texts).not.toMatch(/últimas|apúrate|quedan pocas|solo hoy/i);
  });
});

describe("STOCK", () => {
  it("starts unknown until the cash guard reports", () => {
    expect(STOCK.status).toBe("unknown");
  });
});
