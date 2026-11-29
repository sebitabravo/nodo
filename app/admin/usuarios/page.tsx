import type { Metadata } from "next";
import AdminUsersManager from "@/components/admin/AdminUsersManager";
import store from "@/components/store/store.module.css";

export const metadata: Metadata = {
  title: "Usuarios · Admin",
  description: "Gestión de usuarios y roles en el panel administrativo de NODO.",
};

export default function AdminUsersPage() {
  return (
    <main id="contenido" className={store.wrap}>
      <AdminUsersManager />
    </main>
  );
}
