import { NextRequest, NextResponse } from "next/server";
import { getFlowPaymentStatus, type FlowStatusCode } from "@/lib/flow";
import { finalizeFlowOrderStatus } from "@/lib/order-service";

export const dynamic = "force-dynamic";

function redirectToCheckout(path: string) {
  return new NextResponse(null, { status: 303, headers: { Location: path } });
}

async function handleReturn(token: string, outcome?: FlowStatusCode) {
  if (!token) {
    return redirectToCheckout("/checkout/cancelado?reason=missing_token");
  }

  try {
    const status = await getFlowPaymentStatus(token, outcome);
    const order = status ? await finalizeFlowOrderStatus(status, token) : null;

    if (!order) return redirectToCheckout("/checkout/cancelado?reason=unverified");
    const orderId = encodeURIComponent(order.id);
    if (order.paymentStatus === "paid") return redirectToCheckout(`/checkout/exito?order=${orderId}`);
    return redirectToCheckout(`/checkout/cancelado?order=${orderId}&reason=${order.paymentStatus}`);
  } catch {
    return redirectToCheckout("/checkout/cancelado?reason=unverified");
  }
}

// Flow.cl redirige al comprador vía POST (application/x-www-form-urlencoded con token) o GET.
export async function POST(request: NextRequest) {
  const text = await request.text();
  const params = new URLSearchParams(text);
  const token = params.get("token")?.trim() ?? "";
  const rawOutcome = Number(params.get("outcome"));
  const outcome = [1, 2, 3, 4].includes(rawOutcome) ? (rawOutcome as FlowStatusCode) : undefined;
  return handleReturn(token, outcome);
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const token = searchParams.get("token")?.trim() ?? "";
  const rawOutcome = Number(searchParams.get("outcome"));
  const outcome = [1, 2, 3, 4].includes(rawOutcome) ? (rawOutcome as FlowStatusCode) : undefined;
  return handleReturn(token, outcome);
}
