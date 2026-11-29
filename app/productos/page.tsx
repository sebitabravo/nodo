import type { Metadata } from "next";
import CatalogBrowser from "@/components/store/CatalogBrowser";
import store from "@/components/store/store.module.css";

export const metadata: Metadata = { title: "Catálogo" };

export default function CatalogPage() {
  return (
    <main id="contenido" className={store.wrap}>
      <CatalogBrowser />
    </main>
  );
}
