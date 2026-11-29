import Link from "next/link";
import AddToCart from "@/components/store/AddToCart";
import store from "@/components/store/store.module.css";
import styles from "./home.module.css";

export default function StorefrontHero() {
  return (
    <section className={styles.storefrontHero} data-band="dark" aria-labelledby="home-title">
      <div className={styles.storefrontCopy}>
        <p className={styles.storefrontEyebrow}>Hub USB-C 6 en 1 · TP-Link UH6120C</p>
        <h1 id="home-title" className={styles.storefrontTitle}>
          Accesorios para Mac
        </h1>
        <p className={styles.storefrontLead}>
          HDMI 4K, Ethernet Gigabit y carga PD de hasta 100 W. Revisa la compatibilidad con tu modelo.
        </p>
        <div className={styles.storefrontActions}>
          <AddToCart />
          <Link href="#compatibilidad" className={`${store.inlineLink} ${styles.storefrontLink}`}>
            Comprobar mi Mac
          </Link>
        </div>
      </div>
      <div className={styles.storefrontMedia}>
        <img
          className={styles.storefrontPhoto}
          src="/video/poster-1.webp"
          alt="MacBook conectado a una pantalla y a un hub USB-C sobre un escritorio"
          width={1280}
          height={720}
          fetchPriority="high"
          decoding="async"
        />
      </div>
    </section>
  );
}
