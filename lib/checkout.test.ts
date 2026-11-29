import { describe, expect, it } from "vitest";
import { EMPTY_FORM, REGIONS, simulatePayment, validateCheckout, type CheckoutForm } from "./checkout";
import { WORST_FORM } from "./fixtures";

const valid: CheckoutForm = {
  name: "Camila Riquelme",
  email: "camila@correo.cl",
  phone: "",
  rut: "12.345.678-5",
  region: "La Araucanía",
  comuna: "Temuco",
  street: "Av. Alemania 0671",
  unit: "",
};

describe("validateCheckout", () => {
  it("accepts a complete form", () => {
    expect(validateCheckout(valid)).toEqual({});
  });

  it("flags every required field on an empty form", () => {
    const errors = validateCheckout(EMPTY_FORM);
    expect(Object.keys(errors).sort()).toEqual(["comuna", "email", "name", "region", "rut", "street"]);
  });

  it("accepts RUT with dots, without dots and with a lowercase k", () => {
    for (const rut of ["12.345.678-5", "12345678-5", "123456785", "10.000.013-k"]) {
      expect(validateCheckout({ ...valid, rut }).rut).toBeUndefined();
    }
  });

  it("explains a wrong check digit", () => {
    expect(validateCheckout({ ...valid, rut: "12.345.678-9" }).rut).toContain("dígito verificador");
  });

  it("accepts long, plus-addressed and subdomain emails", () => {
    for (const email of [
      "maria.jose.fernandez.riquelme+pedidos@departamento-de-informatica.universidad.example.cl",
      "a@b.cl",
      "ops@sub.department.region.example.cl",
    ]) {
      expect(validateCheckout({ ...valid, email }).email).toBeUndefined();
    }
  });

  it("rejects emails without @ or domain", () => {
    expect(validateCheckout({ ...valid, email: "camila.correo.cl" }).email).toBeDefined();
    expect(validateCheckout({ ...valid, email: "camila@correo" }).email).toBeDefined();
  });

  it("accepts comunas with spaces, accents and apostrophes, and rejects digits", () => {
    for (const comuna of ["Padre Las Casas", "Ñuñoa", "O'Higgins", "Pedro Aguirre Cerda"]) {
      expect(validateCheckout({ ...valid, comuna }).comuna).toBeUndefined();
    }
    expect(validateCheckout({ ...valid, comuna: "Temuco 2" }).comuna).toBeDefined();
  });

  it("requires a street number", () => {
    expect(validateCheckout({ ...valid, street: "Av. Alemania" }).street).toBeDefined();
  });

  it("validates the optional phone only when filled", () => {
    expect(validateCheckout({ ...valid, phone: "+56 9 1234 5678" }).phone).toBeUndefined();
    expect(validateCheckout({ ...valid, phone: "12345" }).phone).toBeDefined();
  });

  it("accepts the worst-case address, name, email and region a real customer can type", () => {
    expect(validateCheckout(WORST_FORM)).toEqual({});
  });

  it("enforces the length limits with a clear message", () => {
    expect(validateCheckout({ ...valid, name: "A".repeat(101) }).name).toContain("máximo 100");
  });

  it("only accepts one of the 16 regions", () => {
    expect(REGIONS).toHaveLength(16);
    expect(validateCheckout({ ...valid, region: "Araucanía" }).region).toBeDefined();
  });
});

describe("simulatePayment", () => {
  const lines = [{ productId: "tp-link-uh6120c", qty: 3 }];

  it("refuses an empty cart", () => {
    expect(simulatePayment([], null, 0)).toEqual({ ok: false, reason: "empty" });
  });

  it("fails without charging when stock ran out during payment", () => {
    expect(simulatePayment(lines, 1, 0)).toEqual({ ok: false, reason: "stock", available: 1 });
  });

  it("returns an order id when the payment goes through", () => {
    const result = simulatePayment(lines, null, 1795904000000);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.orderId).toMatch(/^NODO-[0-9A-Z]{6}$/);
  });
});
