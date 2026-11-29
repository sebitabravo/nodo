import { afterEach, describe, expect, it, vi } from "vitest";
import { sendOrderConfirmationEmail } from "./mailer";
import type { DemoOrder } from "./demo-orders";

const SAMPLE_ORDER: DemoOrder = {
  id: "NODO-MAIL-TEST-1",
  createdAt: Date.now(),
  items: [{ title: "Hub USB-C 6 en 1 TP-Link UH6120C", qty: 1, price: 34990 }],
  subtotal: 34990,
  shipping: 4000,
  state: "Confirmado",
  paymentMethod: "card",
  paymentStatus: "paid",
  destination: "Temuco, La Araucanía",
  customerEmail: "cliente@example.com",
};

describe("sendOrderConfirmationEmail", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("skips cleanly when RESEND_API_KEY is not configured", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    const res = await sendOrderConfirmationEmail(SAMPLE_ORDER);
    expect(res.status).toBe("skipped");
  });

  it("posts full contract confirmation email to Resend when configured", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test_123");
    vi.stubEnv("EMAIL_FROM", "NODO <pedidos@nodo.cl>");
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ id: "email_abc" }), { status: 200, headers: { "Content-Type": "application/json" } }),
    );

    const res = await sendOrderConfirmationEmail({ ...SAMPLE_ORDER, id: "NODO-MAIL-TEST-2" });
    expect(res).toEqual({ status: "sent", id: "email_abc" });
    expect(fetchMock).toHaveBeenCalledOnce();
    const [, init] = fetchMock.mock.calls[0];
    const body = JSON.parse(String(init?.body)) as { subject: string; text: string; to: string[] };
    expect(body.to).toEqual(["cliente@example.com"]);
    expect(body.text).toContain("copia íntegra");
  });
});
