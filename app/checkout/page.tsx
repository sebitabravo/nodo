import type { Metadata } from "next";
import CheckoutFlow from "@/components/checkout/CheckoutFlow";

export const metadata: Metadata = {
  title: "Finalizar compra",
  description: "Datos de despacho y pago del pedido en NODO.",
};

export default function CheckoutPage() {
  return <CheckoutFlow />;
}
