import type { Metadata } from "next";
import OrderBoard from "@/components/store/OrderBoard";
import store from "@/components/store/store.module.css";

export const metadata: Metadata = {
  title: "Gestión de pedidos",
  description: "Panel de operación para avanzar estados de pedidos y controlar el inventario disponible en NODO.",
};

export default function OperationsPage() {
  return (
    <main id="contenido" className={store.wrap}>
      <OrderBoard manage={true} />
    </main>
  );
}
