import { describe, expect, it } from "vitest";
import { shippingQuoteForRegion } from "./shipping";

describe("shippingQuoteForRegion", () => {
  it("keeps the $4.000 pilot base rate for La Araucanía and default region", () => {
    expect(shippingQuoteForRegion("La Araucanía")).toMatchObject({ zone: "local", cost: 4000 });
    expect(shippingQuoteForRegion("")).toMatchObject({ zone: "local", cost: 4000 });
  });

  it("quotes central-south and extreme Chilean regions cleanly", () => {
    expect(shippingQuoteForRegion("Metropolitana de Santiago")).toMatchObject({ zone: "central-south", cost: 4990 });
    expect(shippingQuoteForRegion("Biobío")).toMatchObject({ zone: "central-south", cost: 4990 });
    expect(shippingQuoteForRegion("Aysén del General Carlos Ibáñez del Campo")).toMatchObject({ zone: "extreme", cost: 6990 });
    expect(shippingQuoteForRegion("Magallanes y de la Antártica Chilena")).toMatchObject({ zone: "extreme", cost: 6990 });
    expect(shippingQuoteForRegion("Arica y Parinacota")).toMatchObject({ zone: "extreme", cost: 6990 });
  });
});
