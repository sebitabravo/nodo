import type { Metadata } from "next";
import AdminEconomics from "@/components/admin/AdminEconomics";
import store from "@/components/store/store.module.css";

export const metadata: Metadata = {
  title: "Economía y Compuertas · Admin",
  description: "Libro de contribución, guardia de caja, comisiones Flow y compuertas G1–G4 en NODO.",
};

export default function AdminEconomicsPage() {
  return (
    <main id="contenido" className={store.wrap}>
      <AdminEconomics />
    </main>
  );
}
