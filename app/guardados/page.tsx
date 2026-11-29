import type { Metadata } from "next";
import SavedProductsView from "@/components/store/SavedProductsView";
import store from "@/components/store/store.module.css";

export const metadata: Metadata = {
  title: "Productos guardados",
  description: "Lista de productos guardados para revisar y agregar al carro en NODO.",
};

export default function SavedProductsPage() {
  return (
    <main id="contenido" className={store.wrap}>
      <SavedProductsView />
    </main>
  );
}
