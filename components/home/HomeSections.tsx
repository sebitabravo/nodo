import Link from "next/link";
import styles from "./home.module.css";
import store from "../store/store.module.css";
import AddToCart from "../store/AddToCart";
import Faq from "../store/Faq";
import { PendingTag, TestLabel } from "../store/ui";
import { HOME_FAQ } from "@/lib/content";
import { GUIDES } from "@/lib/guides";
import { APPLE_DISCLAIMER, SELLER } from "@/lib/legal";

export function Guides() {
  return (
    <section id="guias" className={store.section} aria-labelledby="guias-title">
      <div className={store.wrap}>
        <h2 id="guias-title" className="heading-2">
          Guías para elegir bien
        </h2>
        <ul className={styles.guides}>
          {GUIDES.map((g) => (
            <li key={g.slug} className={styles.guide}>
              <p className="heading-5">{g.title}</p>
              <p className={`${styles.guideText} body-3`}>{g.summary}</p>
              <div className={styles.guideMeta}>
                <TestLabel state="spec" />
                <Link className={store.inlineLink} href={g.path}>
                  Leer guía ({g.readingTime})
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function HomeFaq() {
  const homeQuestions = HOME_FAQ.filter((item) =>
    ["¿Funciona con mi Mac?", "¿Cuántos monitores puedo conectar?", "¿Cuánto cuesta el despacho?", "¿Qué pasa si no me sirve?"].includes(item.q),
  );

  return (
    <section id="preguntas" className={store.section} aria-labelledby="preguntas-title">
      <div className={store.wrap}>
        <h2 id="preguntas-title" className="heading-2">
          Antes de comprar
        </h2>
        <Faq items={homeQuestions} />
      </div>
    </section>
  );
}

export function Legal() {
  return (
    <section id="antes-de-comprar" className={store.section} aria-labelledby="legal-title">
      <div className={store.wrap}>
        <h2 id="legal-title" className="heading-2">
          Envíos, garantía y quién vende
        </h2>
        <div className={styles.legalGrid}>
          <div id="envios" className={styles.legalBlock}>
            <h3 className="heading-6">Envíos y plazos</h3>
            <p className="body-6">
              El proveedor despacha directo a tu dirección tras confirmar el pago. El envío se cobra aparte con la
              tarifa del courier para tu comuna; no hay envío gratis ni plazo universal.
            </p>
            <p className={`${styles.pendingLine} body-6`}>
              <PendingTag /> Tarifas por comuna y plazo real del proveedor.
            </p>
            <Link className={store.inlineLink} href="/envios">
              Ver política de envíos
            </Link>
          </div>
          <div id="cambios" className={styles.legalBlock}>
            <h3 className="heading-6">Cambios, devoluciones y garantía</h3>
            <p className="body-6">
              Tienes 10 días desde la recepción para arrepentirte (90 sin confirmación con copia íntegra del contrato).
              Durante los 6 meses de garantía legal eliges devolución, cambio o reparación, y NODO responde aunque el
              proveedor no lo haga.
            </p>
            <p className={`${styles.pendingLine} body-6`}>
              <PendingTag /> Quién paga el envío de vuelta y en qué plazo.
            </p>
            <Link className={store.inlineLink} href="/cambios-y-garantia">
              Ver cambios y garantía
            </Link>
          </div>
          <div id="terminos" className={styles.legalBlock}>
            <h3 className="heading-6">Términos, privacidad y contacto</h3>
            <dl className={`${styles.seller} body-6`}>
              {SELLER.filter((r) => r.label !== "Dirección comercial").map((row) => (
                <div key={row.label}>
                  <dt>{row.label === "Nombre o razón social" ? "Nombre" : row.label === "Correo de contacto" ? "Correo" : row.label}</dt>
                  <dd>{row.value ?? <PendingTag />}</dd>
                </div>
              ))}
            </dl>
            <p className="body-6">{APPLE_DISCLAIMER}</p>
            <p className="body-6">
              Datos mínimos y operación diseñada bajo estándar Ley 21.719 (vigencia 15 oct 2027, Ley 21.855).
            </p>
            <Link className={store.inlineLink} href="/terminos-y-privacidad">
              Ver términos, privacidad y pendientes
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Close() {
  return (
    <section className={styles.close} data-band="dark" aria-labelledby="close-title">
      <div className={store.wrap}>
        <p className={styles.sectionEyebrow}>Listo para tu escritorio</p>
        <h2 id="close-title" className={styles.closeWord}>
          Encaja.
        </h2>
        <div className={styles.closeActions}>
          <AddToCart />
          <Link className={`${store.button} button-md`} data-tone="secondary" href="#compatibilidad">
            Revisar mi Mac primero
          </Link>
        </div>
      </div>
    </section>
  );
}
