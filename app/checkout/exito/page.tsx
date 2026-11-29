import { redirect } from "next/navigation";
import type { Metadata } from "next";
import FlowSuccessView from "@/components/checkout/FlowSuccessView";
import { getOrderAccess } from "@/lib/auth";
import { isDatabaseConfigured } from "@/lib/db";
import { getOrderFromDb, getLocalFlowOrderStore } from "@/lib/order-service";

export const metadata: Metadata = {
  title: "Pago confirmado",
  description: "Confirmación de pago Flow y acceso al comprobante de tu pedido en NODO.",
};

export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  const { order: orderId } = await searchParams;
  if (typeof orderId !== "string" || !orderId) {
    redirect("/checkout/cancelado?reason=missing_token");
  }
  const access = await getOrderAccess();
  const order = isDatabaseConfigured()
    ? await getOrderFromDb(orderId, access)
    : access.guestIds.includes(orderId) ? getLocalFlowOrderStore().get(orderId) : undefined;
  if (order?.paymentStatus !== "paid") {
    redirect("/checkout/cancelado?reason=unverified");
  }
  const paymentEnvironment = order.paymentEnvironment ?? (order.flowOrder?.startsWith("FLW-") ? "demo" : undefined);
  return <FlowSuccessView orderId={order.id} flowOrder={order.flowOrder} paymentEnvironment={paymentEnvironment} />;
}
