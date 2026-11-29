import type { Metadata } from "next";
import Link from "next/link";
import prose from "@/components/store/prose.module.css";
import store from "@/components/store/store.module.css";
import { APPLE_DISCLAIMER, PRIVACY_PRINCIPLES, SELLER } from "@/lib/legal";
import { PRODUCT, formatCLP } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Términos, privacidad y contacto",
  description: "Quién vende en NODO, condiciones de compra y política de protección de datos personales (estándar Ley 21.719).",
};

export default function TermsPrivacyPage() {
  const publishedSeller = SELLER.filter((row) => row.value !== null);

  return (
    <main id="contenido" className={store.wrap}>
      <nav aria-label="Ruta" className={`${store.crumbs} caption-2`}>
        <Link href="/">Inicio</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Términos, privacidad y contacto</span>
      </nav>

      <article className={prose.article}>
        <h1 className="heading-2">Términos, privacidad y contacto</h1>
        <p className={`${prose.lead} body-2`}>
          Esta tienda corresponde a una demostración académica de e-commerce desde Temuco. No se realiza ningún cobro ni
          envío real.
        </p>

        <section className={prose.block} aria-labelledby="quien-vende">
          <h2 id="quien-vende" className="heading-5">
            Quién vende
          </h2>
          <dl className={`${prose.facts} body-6`}>
            <div>
              <dt>Tienda</dt>
              <dd>NODO · Accesorios para Mac con compatibilidad revisada</dd>
            </div>
            {publishedSeller.map((row) => (
              <div key={row.label}>
                <dt>{row.label}</dt>
                <dd>{row.value}</dd>
              </div>
            ))}
          </dl>
          <p className="body-6" style={{ marginTop: "var(--s-4)" }}>
            <strong>Aclaración de marca:</strong> {APPLE_DISCLAIMER}
          </p>
        </section>

        <section className={prose.block} aria-labelledby="condiciones-compra">
          <h2 id="condiciones-compra" className="heading-5">
            Condiciones de compra y pago
          </h2>
          <ul className="body-3">
            <li>
              <strong>Precio único con IVA:</strong> el {PRODUCT.title} cuesta {formatCLP(PRODUCT.price)} con IVA
              incluido, igual para todos los medios de pago. El despacho se informa y cobra aparte según tu comuna.
            </li>
            <li>
              <strong>Pago en Flow:</strong> los pagos salen por Flow. NODO nunca ve ni guarda los datos de tu tarjeta.
            </li>
            <li>
              <strong>Boleta electrónica:</strong> emitida mediante la herramienta del SII en operación productiva.
            </li>
            <li>
              <strong>Abastecimiento tras el pago:</strong> solo despachamos pedidos pagados; la orden al proveedor
              nacional se emite una vez acreditado el pago.
            </li>
            <li>
              <strong>Retracto y garantía:</strong> 10 días de retracto desde la recepción (90 sin copia íntegra del
              contrato por correo) y 6 meses de garantía legal. Ver detalle en{" "}
              <Link href="/cambios-y-garantia" className={store.inlineLink}>
                Cambios, devoluciones y garantía
              </Link>
              .
            </li>
          </ul>
        </section>

        <section className={prose.block} aria-labelledby="privacidad">
          <h2 id="privacidad" className="heading-5">
            Protección de datos personales (estándar Ley 21.719)
          </h2>
          <p className="body-3">
            Aunque la vigencia de la Ley 21.719 fue postergada al 15 de octubre de 2027 por la Ley 21.855 (con multas de
            hasta 20.000 UTM), NODO diseña su operación desde el primer día como si ya rigiera:
          </p>
          <dl className={`${prose.facts} body-6`}>
            {PRIVACY_PRINCIPLES.map((item) => (
              <div key={item.title}>
                <dt>{item.title}</dt>
                <dd>{item.body}</dd>
              </div>
            ))}
          </dl>
        </section>
      </article>
    </main>
  );
}
