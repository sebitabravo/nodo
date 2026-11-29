import type { Metadata } from "next";
import AdminAftersalesPanel from "@/components/admin/AdminAftersalesPanel";
import AdminShell from "@/components/admin/AdminShell";
import OrderBoard from "@/components/store/OrderBoard";
import store from "@/components/store/store.module.css";

export const metadata: Metadata = {
  title: "Pedidos y Flow · Admin",
  description: "Gestión de pedidos, pagos Flow, posventa, stock y exportación CSV en NODO.",
};

export default function AdminOrdersPage() {
  return (
    <main id="contenido" className={store.wrap}>
      <AdminShell
        title="Pedidos y Pagos Flow"
        description="Administra el ciclo completo de cada pedido, revisa el estado de pago Flow, gestiona posventa y ajusta el inventario."
      >
        <OrderBoard manage={true} embedded />
        <AdminAftersalesPanel />
      </AdminShell>
    </main>
  );
}
