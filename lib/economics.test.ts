import { describe, expect, it } from "vitest";
import { PLAN, breakEvenOrders, cashGuardUnits, orderEconomics } from "./economics";

describe("orderEconomics", () => {
  it("matches the plan's per-order figures", () => {
    const e = orderEconomics();
    expect(e.net).toBe(29403);
    expect(e.flowFee).toBe(1341);
    expect(e.reserve).toBe(3000);
    expect(e.contributionBeforeCost).toBe(25062);
  });

  it("leaves at most 9.062 per order at the supplier cost cap", () => {
    expect(orderEconomics(PLAN.supplierCostCap).contribution).toBe(9062);
  });

  it("subtracts a lower supplier cost from the same contribution", () => {
    expect(orderEconomics(12000).contribution).toBe(13062);
  });

  it("computes cash guard units and platform break-even orders accurately", () => {
    // At $16.000 net + 19% VAT ($19.040) + $4.000 shipping = $23.040 per order:
    expect(cashGuardUnits(60000, 16000, 4000, 0)).toBe(2);
    expect(cashGuardUnits(23040, 16000, 4000, 0)).toBe(1);
    expect(cashGuardUnits(23040, 16000, 4000, 10000)).toBe(0);
    expect(breakEvenOrders(PLAN.tiendanubeMonthly, 9062)).toBe(2);
    expect(breakEvenOrders(PLAN.shopifyMonthly, 9062)).toBe(3);
    expect(breakEvenOrders(PLAN.shopifyMonthly, 0)).toBeNull();
  });
});
