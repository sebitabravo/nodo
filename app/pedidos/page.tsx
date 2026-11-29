import type { Metadata } from "next";
import OrderBoard from "@/components/store/OrderBoard";
import store from "@/components/store/store.module.css";

export const metadata: Metadata = {
  title: "Mis pedidos",
  description: "Consulta el estado, seguimiento y comprobante de tus pedidos en NODO.",
};

export default function OrdersPage() {
  return (
    <main id="contenido" className={store.wrap}>
      <OrderBoard manage={false} />
    </main>
  );
}
