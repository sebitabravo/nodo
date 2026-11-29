import { afterEach, describe, expect, it, vi } from "vitest";
import type { DemoOrder } from "./demo-orders";
import {
  buildSupplierPurchaseOrder,
  dispatchOrderToSupplier,
  isSafeWebhookUrl,
  isValidSupplierEmail,
  signSupplierPayload,
  type SupplierConfig,
} from "./supplier-dispatch";

const SAMPLE_ORDER: DemoOrder = {
  id: "NODO-DROP-001",
  createdAt: Date.UTC(2026, 10, 29, 18, 0, 0),
  items: [{ title: "Hub USB-C 6 en 1 TP-Link UH6120C", qty: 1, price: 34990 }],
  subtotal: 34990,
  shipping: 4000,
  state: "Confirmado",
  paymentMethod: "card",
  paymentStatus: "paid",
  flowOrder: "FL-90812",
  destination: "Av. Alemania 1234, Temuco, La Araucanía",
  notes: "Dejar en conserjería",
};

const BASE_CONFIG: SupplierConfig = {
  supplierName: "Mayorista Chile SPA",
  supplierEmail: "pedidos@mayorista.cl",
  supplierWebhookUrl: "https://n8n.mayorista.cl/webhook/nodo-orders",
  autoDispatch: true,
  resendConfigured: true,
  webhookSecretConfigured: true,
};

afterEach(() => {
  vi.unstubAllGlobals();
  delete process.env.RESEND_API_KEY;
  delete process.env.SUPPLIER_WEBHOOK_SECRET;
});

describe("supplier-dispatch (dropshipping automático)", () => {
  it("valida URLs seguras bloqueando HTTP plano y hosts internos/SSRF", () => {
    expect(isSafeWebhookUrl("")).toBe(true);
    expect(isSafeWebhookUrl("https://n8n.miempresa.cl/webhook/nodo")).toBe(true);
    expect(isSafeWebhookUrl("http://n8n.miempresa.cl/webhook/nodo")).toBe(false);
    expect(isSafeWebhookUrl("https://localhost/hook")).toBe(false);
    expect(isSafeWebhookUrl("https://127.0.0.1/hook")).toBe(false);
    expect(isSafeWebhookUrl("https://169.254.169.254/latest/meta-data")).toBe(false);
    expect(isSafeWebhookUrl("https://192.168.1.50/hook")).toBe(false);
    expect(isSafeWebhookUrl("https://10.0.0.5/hook")).toBe(false);
  });

  it("valida correos de proveedor correctamente", () => {
    expect(isValidSupplierEmail("")).toBe(true);
    expect(isValidSupplierEmail("despacho@mayorista.cl")).toBe(true);
    expect(isValidSupplierEmail("no-es-correo")).toBe(false);
  });

  it("genera Orden de Compra dropshipping sin precios de venta al público", () => {
    const po = buildSupplierPurchaseOrder(SAMPLE_ORDER, "Mayorista Chile SPA");
    expect(po.subject).toContain("NODO-DROP-001");
    expect(po.text).toContain("1 × Hub USB-C 6 en 1 TP-Link UH6120C");
    expect(po.text).toContain("Av. Alemania 1234, Temuco, La Araucanía");
    expect(po.text).toContain("sin incluir precios de venta");
    expect(po.text).not.toContain("$34.990");
    expect((po.payload.shipping as { blindDropship: boolean }).blindDropship).toBe(true);
  });

  it("firma el payload webhook con HMAC-SHA256 determinístico", () => {
    const sig1 = signSupplierPayload('{"ok":true}', "secret-key");
    const sig2 = signSupplierPayload('{"ok":true}', "secret-key");
    const sigOther = signSupplierPayload('{"ok":false}', "secret-key");
    expect(sig1).toBe(sig2);
    expect(sig1).toHaveLength(64);
    expect(sig1).not.toBe(sigOther);
  });

  it("despacha por correo Resend y webhook firmado cuando ambos canales están activos", async () => {
    process.env.RESEND_API_KEY = "re_test_key";
    process.env.SUPPLIER_WEBHOOK_SECRET = "whsec_test";

    const fetchMock = vi.fn().mockImplementation(async (url: string) => {
      if (url.includes("api.resend.com")) {
        return new Response(JSON.stringify({ id: "email_sup_123" }), { status: 200 });
      }
      return new Response(JSON.stringify({ received: true }), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const res = await dispatchOrderToSupplier(SAMPLE_ORDER, { configOverride: BASE_CONFIG });
    expect(res.status).toBe("sent");
    expect(res.channel).toBe("email+webhook");
    expect(res.ref).toContain("email:email_sup_123");
    expect(res.ref).toContain("webhook:200");
    expect(fetchMock).toHaveBeenCalledTimes(2);

    const webhookCall = fetchMock.mock.calls.find(([u]) => String(u).includes("n8n.mayorista.cl"));
    expect(webhookCall).toBeTruthy();
    const webhookHeaders = (webhookCall?.[1] as RequestInit).headers as Record<string, string>;
    expect(webhookHeaders["X-NODO-Event"]).toBe("order.paid.dispatch");
    expect(webhookHeaders["X-NODO-Signature"]).toMatch(/^[a-f0-9]{64}$/);
  });

  it("evita reenvíos duplicados por idempotencia si la orden ya fue enviada", async () => {
    const alreadySent: DemoOrder = { ...SAMPLE_ORDER, supplierStatus: "sent", supplierRef: "email:prev" };
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const res = await dispatchOrderToSupplier(alreadySent, { configOverride: BASE_CONFIG });
    expect(res.status).toBe("skipped");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("cae limpiamente a modo manual cuando no hay correo ni webhook configurado", async () => {
    const res = await dispatchOrderToSupplier(SAMPLE_ORDER, {
      configOverride: {
        ...BASE_CONFIG,
        supplierEmail: "",
        supplierWebhookUrl: "",
      },
    });
    expect(res.status).toBe("manual");
    expect(res.channel).toBe("manual");
    expect(res.purchaseOrder.text).toContain("NODO-DROP-001");
  });
});
