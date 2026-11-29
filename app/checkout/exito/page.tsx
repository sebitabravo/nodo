import type { Metadata } from "next";
import FlowSuccessView from "@/components/checkout/FlowSuccessView";

export const metadata: Metadata = {
  title: "Pago confirmado",
  description: "Confirmación de pago Flow y acceso al comprobante de tu pedido en NODO.",
};

export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string; flowOrder?: string }>;
}) {
  const { order, flowOrder } = await searchParams;
  return <FlowSuccessView orderId={order ?? ""} flowOrder={flowOrder} />;
}
