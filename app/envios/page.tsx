import type { Metadata } from "next";
import Link from "next/link";
import prose from "@/components/store/prose.module.css";
import store from "@/components/store/store.module.css";
import { PRODUCT, formatCLP } from "@/lib/catalog";
import { PLAN } from "@/lib/economics";

export const metadata: Metadata = {
  title: "Envíos y plazos",
  description: "Cómo despacha NODO en Chile: envío cobrado aparte según comuna, sin envío gratis ni plazos inflados.",
};

export default function ShippingPage() {
  return (
    <main id="contenido" className={store.wrap}>
      <nav aria-label="Ruta" className={`${store.crumbs} caption-2`}>
        <Link href="/">Inicio</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Envíos y plazos</span>
      </nav>

      <article className={prose.article}>
        <h1 className="heading-2">Envíos y plazos</h1>
        <p className={`${prose.lead} body-2`}>
          En NODO operamos desde Temuco: el proveedor nacional despacha directo a tu dirección una vez confirmado tu
          pago.
        </p>

        <section className={prose.block} aria-labelledby="como-funciona">
          <h2 id="como-funciona" className="heading-5">
            Cómo se procesa cada despacho
          </h2>
          <ol className="body-3">
            <li>Confirmas y pagas tu pedido en Flow (solo despachamos pedidos pagados).</li>
            <li>NODO genera la orden al proveedor nacional después de acreditar el pago.</li>
            <li>El proveedor prepara y despacha el {PRODUCT.title} directamente a tu dirección en Chile.</li>
            <li>Te enviamos el aviso de despacho con los datos de seguimiento del envío.</li>
          </ol>
        </section>

        <section className={prose.block} aria-labelledby="tarifa-plazos">
          <h2 id="tarifa-plazos" className="heading-5">
            Tarifa de envío
          </h2>
          <p className="body-3">
            El despacho se cobra aparte según tu comuna y la tarifa del courier. No escondemos el flete dentro del
            precio del producto ni prometemos un plazo universal.
          </p>
          <p className="body-3">
            La tarifa de despacho se calcula automáticamente según tu región al elegir dirección en el checkout: desde{" "}
            {formatCLP(PLAN.shippingReference)} en La Araucanía, $4.990 en zona centro y sur, y $6.990 en zonas
            extremas.
          </p>
        </section>

        <section className={prose.block} aria-labelledby="cobertura">
          <h2 id="cobertura" className="heading-5">
            Datos para entregar sin atrasos
          </h2>
          <p className="body-3">
            Al finalizar la compra te pedimos región, comuna, calle y número, más departamento u oficina y teléfono
            opcionales para que el repartidor pueda contactarte.
          </p>
          <div className={prose.actions}>
            <Link href={PRODUCT.path} className={`${store.button} button-md`}>
              Ver el {PRODUCT.brand} {PRODUCT.model}
            </Link>
            <Link href="/cambios-y-garantia" className={store.inlineLink}>
              Ver cambios, devoluciones y garantía
            </Link>
          </div>
        </section>
      </article>
    </main>
  );
}
