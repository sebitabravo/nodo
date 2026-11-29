import type { Metadata } from "next";
import AdminCategoriesManager from "@/components/admin/AdminCategoriesManager";
import store from "@/components/store/store.module.css";

export const metadata: Metadata = {
  title: "Categorías · Admin",
  description: "Gestión CRUD de categorías del catálogo de NODO.",
};

export default function AdminCategoriesPage() {
  return (
    <main id="contenido" className={store.wrap}>
      <AdminCategoriesManager />
    </main>
  );
}
