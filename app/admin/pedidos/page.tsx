import type { Metadata } from "next";
import AdminAftersalesPanel from "@/components/admin/AdminAftersalesPanel";
import AdminShell from "@/components/admin/AdminShell";
import AdminSupplierPanel from "@/components/admin/AdminSupplierPanel";
import OrderBoard from "@/components/store/OrderBoard";
import store from "@/components/store/store.module.css";

export const metadata: Metadata = {
  title: "Pedidos y Flow · Admin",
  description: "Gestión de pedidos, pagos Flow, despacho automático al proveedor, posventa, stock y exportación CSV en NODO.",
};

export default function AdminOrdersPage() {
  return (
    <main id="contenido" className={store.wrap}>
      <AdminShell
        title="Pedidos y Pagos Flow"
        description="Administra el ciclo completo de cada pedido, automatiza el envío de órdenes al proveedor nacional, gestiona posventa y ajusta el inventario."
      >
        <AdminSupplierPanel />
        <OrderBoard manage={true} embedded />
        <AdminAftersalesPanel />
      </AdminShell>
    </main>
  );
}
