import Link from "next/link";
import styles from "./home.module.css";
import store from "../store/store.module.css";
import AddToCart from "../store/AddToCart";
import LazyMacPicker from "../store/LazyMacPicker";
import { PriceLine } from "../store/ui";
import { PHOTOS } from "@/lib/catalog";

// Banco interactivo: selector de compatibilidad + compra directa del hub.
export default function HeroBanco() {
  return (
    <section id="hero" className={styles.hero} aria-labelledby="hero-title">
      <div>
        <h2 id="hero-title" className={styles.heroTitle}>
          Verifica tu Mac antes de pagar
        </h2>
        <p className={styles.heroSub}>
          El hub TP-Link UH6120C conecta un monitor HDMI, red por cable y accesorios USB. Elige tu modelo y chip para
          ver el límite exacto con su fuente.
        </p>
        <LazyMacPicker id="home-mac" detail="summary" cta="link" />
        <PriceLine />
        <AddToCart showQty showFavorite />
        <Link href="/compatibilidad" className={store.inlineLink}>
          Abrir configurador completo
        </Link>
      </div>
      <div>
        <img
          className={`${styles.heroPhoto} ${store.photo} ${store.encaje}`}
          src={PHOTOS.hero.src}
          alt={PHOTOS.hero.alt}
          width={1000}
          height={1000}
          referrerPolicy="no-referrer"
          loading="lazy"
        />
      </div>
    </section>
  );
}
