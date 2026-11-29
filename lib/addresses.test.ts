import { describe, expect, it } from "vitest";
import { parseAddresses, removeAddress, upsertAddress, validateAddress, type SavedAddress } from "./addresses";

const sample: SavedAddress = {
  id: "addr-1",
  label: "Casa",
  region: "La Araucanía",
  comuna: "Temuco",
  street: "Av. Alemania 0671",
  unit: "",
  isDefault: true,
};

describe("saved addresses", () => {
  it("validates required address fields", () => {
    expect(validateAddress({ label: "A", region: "Otra", comuna: "", street: "Sin numero", unit: "", isDefault: false }))
      .toEqual({
        label: expect.any(String),
        region: expect.any(String),
        comuna: expect.any(String),
        street: expect.any(String),
      });
    expect(validateAddress(sample)).toEqual({});
  });

  it("keeps a single default address across inserts and removals", () => {
    const second: SavedAddress = { ...sample, id: "addr-2", label: "Oficina", isDefault: true };
    const both = upsertAddress([sample], second);
    expect(both.find((a) => a.id === "addr-2")?.isDefault).toBe(true);
    expect(both.find((a) => a.id === "addr-1")?.isDefault).toBe(false);

    const afterDelete = removeAddress(both, "addr-2");
    expect(afterDelete).toHaveLength(1);
    expect(afterDelete[0].isDefault).toBe(true);
  });

  it("parses safely from malformed JSON", () => {
    expect(parseAddresses("broken")).toEqual([]);
    expect(parseAddresses(JSON.stringify([sample, { bad: true }]))).toEqual([sample]);
  });
});
