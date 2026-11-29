"use client";

import Link from "next/link";
import { useEffect } from "react";
import prose from "@/components/store/prose.module.css";
import store from "@/components/store/store.module.css";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("NODO route error:", error);
  }, [error]);

  return (
    <main id="contenido" className={store.wrap}>
      <article className={prose.article}>
        <h1 className="heading-2">Algo no cargó como esperábamos</h1>
        <p className={`${prose.lead} body-2`}>
          Ocurrió un problema temporal al cargar esta vista. Tu carro y tus pedidos siguen seguros; puedes reintentar o
          volver al inicio.
        </p>
        <div className={prose.actions}>
          <button type="button" className={`${store.button} button-md`} onClick={() => reset()}>
            Reintentar
          </button>
          <Link href="/" className={store.inlineLink}>
            Volver al inicio
          </Link>
          <Link href="/productos" className={store.inlineLink}>
            Ir al catálogo
          </Link>
        </div>
      </article>
    </main>
  );
}
