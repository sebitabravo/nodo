import type { Metadata } from "next";
import AdminDashboard from "@/components/admin/AdminDashboard";
import store from "@/components/store/store.module.css";

export const metadata: Metadata = {
  title: "Panel de Administración",
  description: "Dashboard administrativo de NODO: ventas, productos, categorías, pedidos Flow y usuarios.",
};

export default function AdminPage() {
  return (
    <main id="contenido" className={store.wrap}>
      <AdminDashboard />
    </main>
  );
}
