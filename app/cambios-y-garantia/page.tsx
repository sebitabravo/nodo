import type { Metadata } from "next";
import Link from "next/link";
import prose from "@/components/store/prose.module.css";
import store from "@/components/store/store.module.css";
import { PRODUCT } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Cambios, devoluciones y garantía",
  description: "Derecho a retracto de 10 días y garantía legal de 6 meses en NODO, explicados sin letra chica.",
};

export default function ReturnsWarrantyPage() {
  return (
    <main id="contenido" className={store.wrap}>
      <nav aria-label="Ruta" className={`${store.crumbs} caption-2`}>
        <Link href="/">Inicio</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Cambios, devoluciones y garantía</span>
      </nav>

      <article className={prose.article}>
        <h1 className="heading-2">Cambios, devoluciones y garantía</h1>
        <p className={`${prose.lead} body-2`}>
          En Chile la Ley del Consumidor protege tus compras online con reglas claras: retracto de 10 días y garantía
          legal de 6 meses.
        </p>

        <section className={prose.block} aria-labelledby="retracto">
          <h2 id="retracto" className="heading-5">
            Derecho a retracto: 10 días desde la recepción
          </h2>
          <p className="body-3">
            Tienes <strong>10 días corridos desde que recibes el hub</strong> para arrepentirte de la compra y pedir la
            devolución del dinero, sin necesidad de explicar el motivo.
          </p>
          <p className="body-3">
            Para mantener ese plazo en 10 días, NODO envía por correo la confirmación de la compra con{" "}
            <strong>copia íntegra del contrato</strong>. Sin esa confirmación escrita, la ley extiende el retracto a{" "}
            <strong>90 días</strong>.
          </p>
        </section>

        <section className={prose.block} aria-labelledby="garantia-legal">
          <h2 id="garantia-legal" className="heading-5">
            Garantía legal de 6 meses
          </h2>
          <p className="body-3">
            Si el {PRODUCT.title} llega con defectos o presenta una falla de fábrica dentro de los{" "}
            <strong>6 meses</strong> contados desde la recepción, eliges libremente entre:
          </p>
          <ul className="body-3">
            <li>Devolución íntegra del dinero.</li>
            <li>Cambio del producto por una unidad nueva.</li>
            <li>Reparación gratuita.</li>
          </ul>
          <p className="body-3">
            <strong>NODO responde directamente frente a ti aunque el proveedor no lo haga.</strong> No te derivamos a un
            tercero para resolver una garantía legal.
          </p>

          <div className={prose.actions}>
            <Link href="/compatibilidad" className={`${store.button} button-md`}>
              Revisar compatibilidad antes de comprar
            </Link>
            <Link href="/terminos-y-privacidad" className={store.inlineLink}>
              Ver términos, privacidad y quién vende
            </Link>
          </div>
        </section>
      </article>
    </main>
  );
}
