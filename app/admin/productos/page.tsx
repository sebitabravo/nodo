import type { Metadata } from "next";
import AdminProductsManager from "@/components/admin/AdminProductsManager";
import store from "@/components/store/store.module.css";

export const metadata: Metadata = {
  title: "Productos · Admin",
  description: "Gestión CRUD de productos del catálogo de NODO.",
};

export default function AdminProductsPage() {
  return (
    <main id="contenido" className={store.wrap}>
      <AdminProductsManager />
    </main>
  );
}
