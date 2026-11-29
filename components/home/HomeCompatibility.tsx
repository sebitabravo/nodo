import Link from "next/link";
import LazyMacPicker from "@/components/store/LazyMacPicker";
import store from "@/components/store/store.module.css";
import { COMPAT_ROWS } from "@/lib/compat-data";
import styles from "./home.module.css";

export default function HomeCompatibility() {
  return (
    <section
      id="compatibilidad"
      data-band="dark"
      className={`${store.section} ${styles.compatibility}`}
      aria-labelledby="compatibility-title"
    >
      <div className={store.wrap}>
        <div className={styles.compatibilityGrid}>
          <div className={styles.compatibilityCopy}>
            <p className={styles.sectionEyebrow}>Banco de prueba · Compatibilidad</p>
            <h2 id="compatibility-title" className="heading-2">
              Compatibilidad por modelo
            </h2>
            <p className={`${store.sectionLead} ${store.muted} body-3`}>
              Elige tu Mac para verificar sus límites reales de monitor externo, entrega de potencia y fuente de cada dato.
            </p>
            <ul className={styles.compatSpecs} aria-label="Especificaciones verificadas">
              <li>4K @ 60 Hz</li>
              <li>PD 100 W</li>
              <li>{COMPAT_ROWS.length} modelos Mac</li>
            </ul>
            <div className={styles.compatCtaWrap}>
              <Link href="/compatibilidad" className={`${store.button} button-md`} data-tone="secondary">
                Ver matriz completa
              </Link>
            </div>
          </div>
          <LazyMacPicker id="home-mac" detail="summary" cta="link" />
        </div>
      </div>
    </section>
  );
}
