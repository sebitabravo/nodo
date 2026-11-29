"use client";

import Link from "next/link";
import { STORE_PRODUCTS, formatCLP } from "@/lib/catalog";
import { useCart } from "../store/CartProvider";
import store from "../store/store.module.css";
import styles from "./home.module.css";

export default function CatalogShowcase() {
  const { add, setOpen } = useCart();

  return (
    <section id="catalogo" className={`${store.section} ${styles.showcaseSection}`} aria-labelledby="home-catalog-title">
      <div className={store.wrap}>
        <div className={styles.showcaseHead}>
          <div>
            <p className={styles.sectionEyebrow}>Colección NODO</p>
            <h2 id="home-catalog-title" className="heading-2">
              Accesorios para el escritorio
            </h2>
            <p className={`${store.sectionLead} ${store.muted} body-3`}>
              El hub USB-C UH6120C y dos complementos diseñados para encajar con tu Mac.
            </p>
          </div>
          <Link href="/productos" className={`${store.button} button-md`} data-tone="secondary">
            Ver catálogo completo
          </Link>
        </div>

        <ul className={styles.showcaseGrid}>
          {STORE_PRODUCTS.map((product) => {
            const cover = product.images[0];
            return (
              <li key={product.id} className={styles.galleryCard}>
                <div className={styles.galleryTile}>
                  <Link href={product.path} className={styles.galleryLink} aria-label={product.title}>
                    <img
                      className={styles.galleryPhoto}
                      src={cover.src}
                      alt={cover.alt}
                      width={480}
                      height={480}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                    />
                  </Link>
                  <button
                    type="button"
                    className={styles.galleryQuickAdd}
                    aria-label={`Agregar ${product.title} al carro`}
                    onClick={() => {
                      add(product.id);
                      setOpen(true);
                    }}
                  >
                    Agregar +
                  </button>
                </div>

                <div className={styles.galleryInfo}>
                  <div className={styles.galleryRow}>
                    <h3 className={styles.galleryTitle}>
                      <Link href={product.path}>{product.title}</Link>
                    </h3>
                    <p className={styles.galleryPrice}>{formatCLP(product.price)}</p>
                  </div>
                  <div className={styles.gallerySubRow}>
                    <p className={`${store.muted} caption-2`}>{product.category}</p>
                    <Link href={product.path} className={styles.galleryMore}>
                      Ver ficha y 3D →
                    </Link>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
