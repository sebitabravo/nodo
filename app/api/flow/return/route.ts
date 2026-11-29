import { NextRequest, NextResponse } from "next/server";
import { FLOW_STATUS, getFlowPaymentStatus, type FlowStatusCode } from "@/lib/flow";
import { finalizeFlowOrderStatus } from "@/lib/order-service";

export const dynamic = "force-dynamic";

async function handleReturn(request: NextRequest, token: string, outcome?: FlowStatusCode) {
  const origin = request.nextUrl.origin;
  if (!token) {
    return NextResponse.redirect(`${origin}/checkout/cancelado?reason=missing_token`, 303);
  }

  const status = await getFlowPaymentStatus(token, outcome);
  if (!status) {
    return NextResponse.redirect(`${origin}/checkout/cancelado?reason=invalid_token`, 303);
  }

  const paymentStatus =
    status.status === FLOW_STATUS.PAID
      ? "paid"
      : status.status === FLOW_STATUS.REJECTED
        ? "rejected"
        : status.status === FLOW_STATUS.ANNULLED
          ? "annulled"
          : "pending";

  await finalizeFlowOrderStatus(status.commerceOrder, paymentStatus, status.flowOrder);

  if (status.status === FLOW_STATUS.PAID) {
    return NextResponse.redirect(
      `${origin}/checkout/exito?order=${encodeURIComponent(status.commerceOrder)}&flowOrder=${encodeURIComponent(status.flowOrder)}&mode=${status.mode}`,
      303,
    );
  }

  return NextResponse.redirect(
    `${origin}/checkout/cancelado?order=${encodeURIComponent(status.commerceOrder)}&reason=${paymentStatus}`,
    303,
  );
}

// Flow.cl redirige al comprador vía POST (application/x-www-form-urlencoded con token) o GET.
export async function POST(request: NextRequest) {
  const text = await request.text();
  const params = new URLSearchParams(text);
  const token = params.get("token")?.trim() ?? "";
  const rawOutcome = Number(params.get("outcome"));
  const outcome = [1, 2, 3, 4].includes(rawOutcome) ? (rawOutcome as FlowStatusCode) : undefined;
  return handleReturn(request, token, outcome);
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const token = searchParams.get("token")?.trim() ?? "";
  const rawOutcome = Number(searchParams.get("outcome"));
  const outcome = [1, 2, 3, 4].includes(rawOutcome) ? (rawOutcome as FlowStatusCode) : undefined;
  return handleReturn(request, token, outcome);
}
