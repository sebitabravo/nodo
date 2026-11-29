import type { Metadata } from "next";
import OrderBoard from "@/components/store/OrderBoard";
import store from "@/components/store/store.module.css";

export const metadata: Metadata = {
  title: "Mis pedidos",
  description: "Consulta el estado y detalle de tus pedidos de prueba guardados en este navegador.",
};

export default function OrdersPage() {
  return (
    <main id="contenido" className={store.wrap}>
      <OrderBoard manage={false} />
    </main>
  );
}
