import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createFlowPayment, isFlowConfigured } from "@/lib/flow";
import { attachFlowDataToOrder, createFlowAwareOrder } from "@/lib/order-service";

export const dynamic = "force-dynamic";

function resolveOrigin(request: NextRequest): string {
  const configured = process.env.SITE_URL?.trim();
  if (configured) return configured.replace(/\/$/, "");
  return request.nextUrl.origin;
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Cuerpo JSON inválido." }, { status: 400 });
  }

  const raw = (body ?? {}) as Record<string, unknown>;
  const email = typeof raw.email === "string" ? raw.email.trim() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Ingresa un correo electrónico válido para Flow." }, { status: 400 });
  }

  const user = await getCurrentUser();
  const orderResult = await createFlowAwareOrder({
    lines: Array.isArray(raw.lines) ? raw.lines : [],
    paymentMethod: raw.paymentMethod === "transfer" ? "transfer" : "card",
    region: typeof raw.region === "string" ? raw.region : undefined,
    destination: typeof raw.destination === "string" ? raw.destination : undefined,
    notes: typeof raw.notes === "string" ? raw.notes : undefined,
    customerEmail: email,
    userId: user?.id ?? null,
    initialPaymentStatus: "pending",
  });

  if (!orderResult.ok) {
    return NextResponse.json(
      { error: orderResult.error, productId: orderResult.productId, available: orderResult.available },
      { status: orderResult.status },
    );
  }

  const order = orderResult.order;
  const total = order.subtotal + order.shipping;
  const origin = resolveOrigin(request);

  try {
    const flow = await createFlowPayment({
      commerceOrder: order.id,
      subject: `Pedido NODO ${order.id} (${order.items.map((i) => `${i.qty}x ${i.title}`).join(", ")})`,
      amount: total,
      email,
      urlConfirmation: `${origin}/api/flow/confirmation`,
      urlReturn: `${origin}/api/flow/return`,
      paymentMethod: order.paymentMethod,
      origin,
    });

    await attachFlowDataToOrder(order.id, flow.token, flow.flowOrder);

    return NextResponse.json(
      {
        mode: flow.mode,
        configured: isFlowConfigured(),
        order: { ...order, flowOrder: flow.flowOrder },
        token: flow.token,
        flowOrder: flow.flowOrder,
        redirectUrl: flow.redirectUrl,
      },
      { status: 201 },
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "No pudimos iniciar el pago con Flow." },
      { status: 502 },
    );
  }
}
