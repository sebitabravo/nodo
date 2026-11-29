import type { Metadata } from "next";
import { flowEnvironment } from "@/lib/flow";
import CheckoutFlow from "@/components/checkout/CheckoutFlow";

export const metadata: Metadata = {
  title: "Finalizar compra",
  description: "Datos de despacho y pago del pedido en NODO.",
};

export const dynamic = "force-dynamic";

export default function CheckoutPage() {
  try {
    return <CheckoutFlow paymentEnvironment={flowEnvironment()} />;
  } catch {
    return <CheckoutFlow paymentEnvironment={null} />;
  }
}
