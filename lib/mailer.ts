import { buildOrderConfirmationEmail } from "./emails";
import { demoOrderDate, type DemoOrder } from "./demo-orders";

// Envío real de correo de confirmación con copia íntegra del contrato vía Resend API
// (sin dependencias externas). Si RESEND_API_KEY no está definida, retorna "skipped" sin fallar.

export interface MailResult {
  status: "sent" | "skipped" | "failed";
  id?: string;
}

const sentOrders = new Set<string>();

export async function sendOrderConfirmationEmail(order: DemoOrder, recipientEmail?: string | null): Promise<MailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const to = recipientEmail?.trim() || order.customerEmail?.trim() || "";
  if (!apiKey || !to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    return { status: "skipped" };
  }
  if (sentOrders.has(order.id)) {
    return { status: "skipped" };
  }

  const from = process.env.EMAIL_FROM?.trim() || "NODO <onboarding@resend.dev>";
  const [comuna = "Temuco", region = "La Araucanía"] = (order.destination ?? "Temuco, La Araucanía")
    .split(",")
    .map((part) => part.trim());

  const template = buildOrderConfirmationEmail({
    orderId: order.id,
    dateLabel: demoOrderDate.format(order.createdAt),
    items: order.items,
    subtotal: order.subtotal,
    shipping: order.shipping,
    mode: "live",
    customer: {
      name: "Cliente NODO",
      email: to,
      phone: "",
      rut: "Según boleta electrónica",
      region,
      comuna,
      street: order.destination ?? "Dirección registrada en pedido",
      unit: "",
    },
  });

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject: template.subject,
        text: template.body,
      }),
    });

    if (!res.ok) {
      return { status: "failed" };
    }
    const data = (await res.json().catch(() => null)) as { id?: string } | null;
    sentOrders.add(order.id);
    return { status: "sent", id: data?.id };
  } catch {
    return { status: "failed" };
  }
}
