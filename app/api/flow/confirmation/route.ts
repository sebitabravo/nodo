import { NextRequest, NextResponse } from "next/server";
import { getFlowPaymentStatus, type FlowStatusCode } from "@/lib/flow";
import { sendOrderConfirmationEmail } from "@/lib/mailer";
import { finalizeFlowOrderStatus } from "@/lib/order-service";
import { dispatchOrderToSupplier } from "@/lib/supplier-dispatch";

export const dynamic = "force-dynamic";

async function extractTokenAndOutcome(request: NextRequest): Promise<{ token: string; outcome?: FlowStatusCode }> {
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const token = typeof body.token === "string" ? body.token.trim() : "";
    const rawOutcome = Number(body.outcome);
    const outcome = [1, 2, 3, 4].includes(rawOutcome) ? (rawOutcome as FlowStatusCode) : undefined;
    return { token, outcome };
  }
  const text = await request.text();
  const params = new URLSearchParams(text);
  const token = params.get("token")?.trim() ?? "";
  const rawOutcome = Number(params.get("outcome"));
  const outcome = [1, 2, 3, 4].includes(rawOutcome) ? (rawOutcome as FlowStatusCode) : undefined;
  return { token, outcome };
}

// Webhook oficial urlConfirmation de Flow.cl (POST x-www-form-urlencoded con token).
export async function POST(request: NextRequest) {
  const { token, outcome } = await extractTokenAndOutcome(request);
  if (!token) {
    return NextResponse.json({ error: "Token de Flow faltante." }, { status: 400 });
  }

  try {
    const status = await getFlowPaymentStatus(token, outcome);
    if (!status) {
      return NextResponse.json({ error: "Token de Flow inválido o no verificable." }, { status: 400 });
    }
    const order = await finalizeFlowOrderStatus(status, token);
    if (!order) return NextResponse.json({ error: "El pago no corresponde a un pedido activo." }, { status: 409 });
    if (status.status === 2) {
      await Promise.allSettled([
        sendOrderConfirmationEmail(order, status.payer),
        dispatchOrderToSupplier(order),
      ]);
    }
    return NextResponse.json({
      ok: true,
      mode: status.mode,
      commerceOrder: order.id,
      flowOrder: order.flowOrder,
      status: status.status,
      paymentStatus: order.paymentStatus,
    });
  } catch {
    return NextResponse.json({ error: "No pudimos verificar el pago en este momento." }, { status: 503 });
  }
}
