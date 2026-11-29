import type { Metadata } from "next";
import AddressBook from "@/components/store/AddressBook";
import store from "@/components/store/store.module.css";

export const metadata: Metadata = {
  title: "Direcciones de despacho",
  description: "Guarda y edita tus direcciones frecuentes en este navegador para agilizar el checkout en NODO.",
};

export default function AddressesPage() {
  return (
    <main id="contenido" className={store.wrap}>
      <AddressBook />
    </main>
  );
}
