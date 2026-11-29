import type { Metadata } from "next";
import FlowCancelView from "@/components/checkout/FlowCancelView";

export const metadata: Metadata = {
  title: "Pago cancelado",
  description: "El pago fue cancelado o rechazado y tu carro sigue guardado en NODO.",
};

export default async function CheckoutCancelledPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string; reason?: string }>;
}) {
  const { order, reason } = await searchParams;
  return <FlowCancelView orderId={order} reason={reason} />;
}
