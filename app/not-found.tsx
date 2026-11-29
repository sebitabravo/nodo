import type { Metadata } from "next";
import Link from "next/link";
import prose from "@/components/store/prose.module.css";
import store from "@/components/store/store.module.css";
import { PRODUCT } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Página no encontrada",
  description: "La ruta solicitada no existe en NODO.",
};

export default function NotFound() {
  return (
    <main id="contenido" className={store.wrap}>
      <article className={prose.article}>
        <h1 className="heading-2">Esta página no existe</h1>
        <p className={`${prose.lead} body-2`}>
          El enlace puede estar vencido o mal escrito. Desde acá puedes volver al inicio, revisar el catálogo o comprobar
          si el hub funciona con tu Mac.
        </p>
        <div className={prose.actions}>
          <Link href="/compatibilidad" className={`${store.button} button-md`}>
            ¿Funciona con mi Mac?
          </Link>
          <Link href={PRODUCT.path} className={store.inlineLink}>
            Ver {PRODUCT.brand} {PRODUCT.model}
          </Link>
          <Link href="/productos" className={store.inlineLink}>
            Ver catálogo
          </Link>
          <Link href="/" className={store.inlineLink}>
            Volver al inicio
          </Link>
        </div>
      </article>
    </main>
  );
}
