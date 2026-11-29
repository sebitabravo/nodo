import { describe, expect, it } from "vitest";
import { REVIEWS, verifiedReviews, type Review } from "./reviews";

const base: Omit<Review, "orderId"> = { author: "Camila R.", date: "2026-12-02", text: "Funciona con mi Air M2." };

describe("verifiedReviews", () => {
  it("keeps reviews attributable to an order", () => {
    expect(verifiedReviews([{ ...base, orderId: "NODO-1042" }])).toHaveLength(1);
  });

  it("drops reviews with no order or a blank order id", () => {
    expect(verifiedReviews([{ ...base, orderId: null }, { ...base, orderId: "  " }])).toEqual([]);
  });

  it("returns an empty list for no input", () => {
    expect(verifiedReviews([])).toEqual([]);
  });
});

describe("REVIEWS", () => {
  it("ships empty until there are real purchases", () => {
    expect(REVIEWS).toEqual([]);
  });
});
