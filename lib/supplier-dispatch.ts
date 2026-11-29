import { createHmac } from "node:crypto";
import { ensureSchema, getSql, isDatabaseConfigured } from "./db";
import { demoOrderDate, type DemoOrder, type SupplierDispatchStatus } from "./demo-orders";
import { getLocalFlowOrderStore } from "./order-service";

// Motor de despacho automático al proveedor nacional (dropshipping B2C/B2B).
// Cuando Flow confirma el pago (status === 2), envía la Orden de Compra al proveedor por:
// 1) Correo automático (Resend API) y/o
// 2) Webhook JSON firmado con HMAC-SHA256 (compatible con n8n, Make, Zapier o API mayorista).
// Si no hay canal configurado aún, prepara la OC lista para copiar/enviar manualmente.

export interface SupplierConfig {
  supplierName: string;
  supplierEmail: string;
  supplierWebhookUrl: string;
  autoDispatch: boolean;
  resendConfigured: boolean;
  webhookSecretConfigured: boolean;
}

export interface SupplierPurchaseOrder {
  orderId: string;
  flowOrder: string | null;
  dateLabel: string;
  supplierName: string;
  destination: string;
  notes: string;
  items: { title: string; qty: number }[];
  subject: string;
  text: string;
  payload: Record<string, unknown>;
}

export interface SupplierDispatchResult {
  status: "sent" | "skipped" | "failed" | "manual";
  channel?: "email" | "webhook" | "email+webhook" | "manual";
  ref?: string;
  error?: string;
  purchaseOrder: SupplierPurchaseOrder;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const globalSupplier = globalThis as typeof globalThis & {
  __nodoSupplierConfig?: Omit<SupplierConfig, "resendConfigured" | "webhookSecretConfigured">;
};

export function isSafeWebhookUrl(raw: string): boolean {
  const value = raw.trim();
  if (!value) return true; // vacío = desactivado
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:") return false;
  const host = parsed.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host === "::1" ||
    host === "[::1]" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    /^127\./.test(host) ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^169\.254\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
    /^0\./.test(host)
  ) {
    return false;
  }
  return true;
}

export function isValidSupplierEmail(raw: string): boolean {
  const value = raw.trim();
  return value === "" || EMAIL_RE.test(value);
}

export function signSupplierPayload(body: string, secret: string): string {
  return createHmac("sha256", secret).update(body).digest("hex");
}

function envFallbackConfig(): Omit<SupplierConfig, "resendConfigured" | "webhookSecretConfigured"> {
  return {
    supplierName: process.env.SUPPLIER_NAME?.trim() || "Proveedor nacional Chile",
    supplierEmail: process.env.SUPPLIER_EMAIL?.trim() || "",
    supplierWebhookUrl: process.env.SUPPLIER_WEBHOOK_URL?.trim() || "",
    autoDispatch: process.env.SUPPLIER_AUTO_DISPATCH !== "0",
  };
}

export async function getSupplierConfig(): Promise<SupplierConfig> {
  const envBase = envFallbackConfig();
  const resendConfigured = Boolean(process.env.RESEND_API_KEY?.trim());
  const webhookSecretConfigured = Boolean(process.env.SUPPLIER_WEBHOOK_SECRET?.trim() || process.env.AUTH_SECRET?.trim());

  if (isDatabaseConfigured()) {
    await ensureSchema();
    const sql = getSql();
    const rows = (await sql`
      SELECT supplier_name, supplier_email, supplier_webhook_url, auto_dispatch
      FROM supplier_config
      WHERE id = 'default'
      LIMIT 1
    `) as {
      supplier_name: string;
      supplier_email: string;
      supplier_webhook_url: string;
      auto_dispatch: boolean;
    }[];
    const row = rows[0];
    if (row) {
      return {
        supplierName: row.supplier_name || envBase.supplierName,
        supplierEmail: row.supplier_email || envBase.supplierEmail,
        supplierWebhookUrl: row.supplier_webhook_url || envBase.supplierWebhookUrl,
        autoDispatch: Boolean(row.auto_dispatch),
        resendConfigured,
        webhookSecretConfigured,
      };
    }
  }

  const mem = globalSupplier.__nodoSupplierConfig ?? envBase;
  return {
    ...mem,
    resendConfigured,
    webhookSecretConfigured,
  };
}

export async function saveSupplierConfig(input: {
  supplierName: string;
  supplierEmail: string;
  supplierWebhookUrl: string;
  autoDispatch: boolean;
}): Promise<{ ok: true; config: SupplierConfig } | { ok: false; error: string }> {
  const supplierName = input.supplierName.trim().slice(0, 80) || "Proveedor nacional Chile";
  const supplierEmail = input.supplierEmail.trim().slice(0, 120);
  const supplierWebhookUrl = input.supplierWebhookUrl.trim().slice(0, 300);
  const autoDispatch = Boolean(input.autoDispatch);

  if (!isValidSupplierEmail(supplierEmail)) {
    return { ok: false, error: "El correo del proveedor no tiene un formato válido." };
  }
  if (!isSafeWebhookUrl(supplierWebhookUrl)) {
    return { ok: false, error: "El webhook debe usar HTTPS hacia un dominio público válido." };
  }

  if (isDatabaseConfigured()) {
    await ensureSchema();
    const sql = getSql();
    await sql`
      INSERT INTO supplier_config (id, supplier_name, supplier_email, supplier_webhook_url, auto_dispatch, updated_at)
      VALUES ('default', ${supplierName}, ${supplierEmail}, ${supplierWebhookUrl}, ${autoDispatch}, now())
      ON CONFLICT (id) DO UPDATE SET
        supplier_name = ${supplierName},
        supplier_email = ${supplierEmail},
        supplier_webhook_url = ${supplierWebhookUrl},
        auto_dispatch = ${autoDispatch},
        updated_at = now()
    `;
  } else {
    globalSupplier.__nodoSupplierConfig = {
      supplierName,
      supplierEmail,
      supplierWebhookUrl,
      autoDispatch,
    };
  }

  return { ok: true, config: await getSupplierConfig() };
}

export function buildSupplierPurchaseOrder(order: DemoOrder, supplierName: string): SupplierPurchaseOrder {
  const dateLabel = demoOrderDate.format(order.createdAt);
  const destination = order.destination?.trim() || "Dirección confirmada en panel NODO";
  const notes = order.notes?.trim() || "Sin observaciones adicionales.";
  const items = order.items.map((item) => ({ title: item.title, qty: item.qty }));

  const text = [
    `ORDEN DE DESPACHO DROPSHIPPING · ${order.id}`,
    `Proveedor: ${supplierName}`,
    `Fecha: ${dateLabel}`,
    ...(order.flowOrder ? [`Pago verificado Flow #: ${order.flowOrder}`] : []),
    "",
    "1. PRODUCTOS A DESPACHAR",
    ...items.map((item) => `- ${item.qty} × ${item.title}`),
    "",
    "2. DESTINO DE ENTREGA DIRECTA",
    `- Dirección / destino: ${destination}`,
    `- Notas de entrega: ${notes}`,
    "",
    "3. INSTRUCCIONES OPERATIVAS NODO",
    "- Despachar directamente al cliente final (sin incluir precios de venta ni boleta del mayorista dentro del paquete).",
    "- Responder este aviso con número de seguimiento y courier para notificar al comprador.",
    "",
    "NODO · Operación desde Temuco",
  ].join("\n");

  const payload = {
    event: "order.paid.dispatch",
    source: "nodo-dropshipping",
    orderId: order.id,
    flowOrder: order.flowOrder ?? null,
    createdAt: new Date(order.createdAt).toISOString(),
    supplierName,
    items,
    shipping: {
      destination,
      notes,
      blindDropship: true,
    },
  };

  return {
    orderId: order.id,
    flowOrder: order.flowOrder ?? null,
    dateLabel,
    supplierName,
    destination,
    notes,
    items,
    subject: `Orden de despacho dropshipping ${order.id} · NODO`,
    text,
    payload,
  };
}

export async function recordSupplierDispatch(
  orderId: string,
  status: SupplierDispatchStatus,
  channel: string,
  ref?: string,
  advanceToPreparing = false,
): Promise<void> {
  const nowIso = new Date().toISOString();
  if (isDatabaseConfigured()) {
    await ensureSchema();
    const sql = getSql();
    await sql`
      UPDATE orders
      SET supplier_status = ${status},
          supplier_channel = ${channel},
          supplier_ref = ${ref ?? null},
          supplier_dispatched_at = CASE WHEN ${status === "sent" || status === "manual"} THEN ${nowIso}::timestamptz ELSE supplier_dispatched_at END,
          state = CASE WHEN ${advanceToPreparing} AND state = 'Confirmado' THEN 'Preparando' ELSE state END
      WHERE id = ${orderId}
    `;
    return;
  }

  const local = getLocalFlowOrderStore().get(orderId);
  if (local) {
    local.supplierStatus = status;
    local.supplierChannel = channel;
    local.supplierRef = ref;
    if (status === "sent" || status === "manual") {
      local.supplierDispatchedAt = Date.now();
    }
    if (advanceToPreparing && local.state === "Confirmado") {
      local.state = "Preparando";
    }
  }
}

export async function dispatchOrderToSupplier(
  order: DemoOrder,
  options: { force?: boolean; configOverride?: SupplierConfig } = {},
): Promise<SupplierDispatchResult> {
  const config = options.configOverride ?? (await getSupplierConfig());
  const purchaseOrder = buildSupplierPurchaseOrder(order, config.supplierName);

  if (!options.force && order.supplierStatus === "sent") {
    return { status: "skipped", channel: "manual", ref: order.supplierRef, purchaseOrder };
  }

  if (!options.force && !config.autoDispatch) {
    return { status: "skipped", purchaseOrder };
  }

  const canEmail = Boolean(process.env.RESEND_API_KEY?.trim() && config.supplierEmail && EMAIL_RE.test(config.supplierEmail));
  const canWebhook = Boolean(config.supplierWebhookUrl && isSafeWebhookUrl(config.supplierWebhookUrl));

  if (!canEmail && !canWebhook) {
    await recordSupplierDispatch(order.id, "manual", "manual", "Sin canal automático configurado");
    return {
      status: "manual",
      channel: "manual",
      ref: "Sin correo/webhook configurado; usar OC manual",
      purchaseOrder,
    };
  }

  const refs: string[] = [];
  const channels: ("email" | "webhook")[] = [];
  const errors: string[] = [];

  if (canEmail) {
    try {
      const apiKey = process.env.RESEND_API_KEY!.trim();
      const from = process.env.EMAIL_FROM?.trim() || "NODO <onboarding@resend.dev>";
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [config.supplierEmail],
          subject: purchaseOrder.subject,
          text: purchaseOrder.text,
        }),
      });
      if (res.ok) {
        const data = (await res.json().catch(() => null)) as { id?: string } | null;
        channels.push("email");
        refs.push(`email:${data?.id ?? "ok"}`);
      } else {
        errors.push(`email HTTP ${res.status}`);
      }
    } catch {
      errors.push("email network error");
    }
  }

  if (canWebhook) {
    try {
      const bodyStr = JSON.stringify(purchaseOrder.payload);
      const secret = process.env.SUPPLIER_WEBHOOK_SECRET?.trim() || process.env.AUTH_SECRET?.trim() || "";
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        "X-NODO-Event": "order.paid.dispatch",
      };
      if (secret) {
        headers["X-NODO-Signature"] = signSupplierPayload(bodyStr, secret);
      }
      const res = await fetch(config.supplierWebhookUrl, {
        method: "POST",
        headers,
        body: bodyStr,
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) {
        channels.push("webhook");
        refs.push(`webhook:${res.status}`);
      } else {
        errors.push(`webhook HTTP ${res.status}`);
      }
    } catch {
      errors.push("webhook network error");
    }
  }

  if (channels.length > 0) {
    const channel: SupplierDispatchResult["channel"] =
      channels.length === 2 ? "email+webhook" : channels[0];
    const ref = refs.join(" · ");
    await recordSupplierDispatch(order.id, "sent", channel, ref, true);
    return { status: "sent", channel, ref, purchaseOrder };
  }

  const errSummary = errors.join("; ") || "No se pudo contactar al proveedor.";
  await recordSupplierDispatch(order.id, "failed", canEmail && canWebhook ? "email+webhook" : canEmail ? "email" : "webhook", errSummary);
  return { status: "failed", error: errSummary, purchaseOrder };
}
