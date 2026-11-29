import { describe, expect, it } from "vitest";
import { buildDispatchEmail, buildOrderConfirmationEmail, buildStockoutRefundEmail } from "./emails";
import { EMPTY_FORM } from "./checkout";

describe("email templates", () => {
  it("includes the full contract copy, 10/90-day retracto, 6-month warranty, and Apple disclaimer", () => {
    const email = buildOrderConfirmationEmail({
      orderId: "NODO-ABC123",
      dateLabel: "28 nov 2026",
      items: [{ title: "Hub", qty: 1, price: 34990 }],
      shipping: 4000,
      subtotal: 34990,
      customer: {
        ...EMPTY_FORM,
        name: "Camila Riquelme",
        email: "camila@correo.cl",
        rut: "12.345.678-5",
        region: "La Araucanía",
        comuna: "Temuco",
        street: "Av. Alemania 0671",
      },
    });

    expect(email.subject).toContain("NODO-ABC123");
    expect(email.body).toContain("copia íntegra");
    expect(email.body).toContain("10 días");
    expect(email.body).toContain("90 días");
    expect(email.body).toContain("6 meses");
    expect(email.body).toContain("NODO no es distribuidor oficial de Apple");
    expect(email.body).toContain("Ley 21.719");
    expect(email.body).toContain("Flow");
    expect(email.body).toContain("Total: $38.990");
    expect(email.body).toContain("no genera cobro ni boleta");
    expect(email.body).not.toContain("TP-Link (2 años");

    const liveEmail = buildOrderConfirmationEmail({
      orderId: "NODO-LIVE1",
      dateLabel: "29 nov 2026",
      items: [{ title: "Hub", qty: 1, price: 34990 }],
      shipping: 4000,
      subtotal: 34990,
      mode: "live",
      customer: { ...EMPTY_FORM, name: "Camila Riquelme", email: "camila@correo.cl" },
    });
    expect(liveEmail.body).toContain("Confirmación de compra del pedido NODO-LIVE1");
    expect(liveEmail.body).not.toContain("pedido simulado");
    expect(liveEmail.body).not.toContain("no genera cobro");
  });

  it("never fabricates tracking numbers or courier names in dispatch email", () => {
    const email = buildDispatchEmail("NODO-ABC123", "Camila");
    expect(email.body).toContain("10 días");
    expect(email.body).not.toMatch(/Chilexpress|Starken|Blue Express/i);
  });

  it("handles stockout cancellation without substituting products", () => {
    const email = buildStockoutRefundEmail("NODO-ABC123", "Camila");
    expect(email.body).toContain("No despacharemos un producto sustituto");
    expect(email.body).toContain("devolución íntegra");
  });
});
