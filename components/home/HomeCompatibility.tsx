import Link from "next/link";
import LazyMacPicker from "@/components/store/LazyMacPicker";
import store from "@/components/store/store.module.css";
import styles from "./home.module.css";

export default function HomeCompatibility() {
  return (
    <section id="compatibilidad" className={`${store.section} ${styles.compatibility}`} aria-labelledby="compatibility-title">
      <div className={store.wrap}>
        <div className={styles.compatibilityGrid}>
          <div>
            <h2 id="compatibility-title" className="heading-2">
              Compatibilidad por modelo
            </h2>
            <p className={`${store.sectionLead} ${store.muted} body-3`}>
              Elige tu Mac para ver sus límites de monitor y carga, junto con la fuente de cada dato.
            </p>
            <Link href="/compatibilidad" className={store.inlineLink}>
              Ver todos los modelos
            </Link>
          </div>
          <LazyMacPicker id="home-mac" detail="summary" cta="link" />
        </div>
      </div>
    </section>
  );
}
