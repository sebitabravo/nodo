import { NextRequest, NextResponse } from "next/server";
import { attachGuestOrderCookie, getCurrentUser } from "@/lib/auth";
import { isDatabaseConfigured } from "@/lib/db";
import { createFlowPayment, flowEnvironment } from "@/lib/flow";
import { attachFlowDataToOrder, cancelUnstartedPayment, createFlowAwareOrder } from "@/lib/order-service";
import { checkRateLimit, clientIpFromRequest } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

function resolveOrigin(request: NextRequest): string {
  const configured = process.env.SITE_URL?.trim();
  if (configured) return configured.replace(/\/$/, "");
  return request.nextUrl.origin;
}

export async function POST(request: NextRequest) {
  const limit = checkRateLimit(`flow:create:${clientIpFromRequest(request)}`, 12, 10 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Demasiados intentos de pago seguidos. Espera unos minutos e inténtalo de nuevo." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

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

  let environment;
  try {
    environment = flowEnvironment();
  } catch {
    return NextResponse.json({ error: "El sistema de pago no está disponible en este momento." }, { status: 503 });
  }

  const origin = resolveOrigin(request);
  if (environment !== "demo" && (!process.env.SITE_URL || !origin.startsWith("https://"))) {
    return NextResponse.json({ error: "El sistema de pago no tiene un sitio de retorno configurado." }, { status: 503 });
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

  try {
    const flow = await createFlowPayment({
      commerceOrder: order.id,
      subject: `Pedido NODO ${order.id} (${order.items.map((i) => `${i.qty}x ${i.title}`).join(", ")})`,
      amount: total,
      email,
      urlConfirmation: `${origin}/api/flow/confirmation`,
      urlReturn: `${origin}/api/flow/return`,
      paymentMethod: order.paymentMethod,
    });

    await attachFlowDataToOrder(order.id, flow);

    const response = NextResponse.json(
      {
        mode: flow.mode,
        configured: flow.mode === "flow",
        environment: flow.environment,
        order: { ...order, flowOrder: flow.flowOrder, paymentEnvironment: flow.environment },
        token: flow.token,
        flowOrder: flow.flowOrder,
        redirectUrl: flow.redirectUrl,
      },
      { status: 201 },
    );
    return user && isDatabaseConfigured() ? response : attachGuestOrderCookie(response, order.id);
  } catch (error) {
    const payerEmailRejected = error instanceof Error && /code 1620\b/.test(error.message);
    if (error instanceof Error && error.message.startsWith("Flow create rejected")) {
      console.error("[flow:create] Flow API rejected payment creation:", error.message);
    } else {
      console.error("[flow:create] payment provider request failed:", error instanceof Error ? error.name : "unknown error");
    }
    await cancelUnstartedPayment(order.id).catch(() => console.error("No se pudo liberar el pedido", order.id));
    return NextResponse.json(
      {
        error: payerEmailRejected
          ? "Flow Sandbox necesita un correo válido del pagador. Corrige el correo e inténtalo de nuevo."
          : "No pudimos iniciar el pago con Flow. Intenta de nuevo.",
      },
      { status: payerEmailRejected ? 422 : 502 },
    );
  }
}
