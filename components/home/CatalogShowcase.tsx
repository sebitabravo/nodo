"use client";

import Link from "next/link";
import { STORE_PRODUCTS, formatCLP } from "@/lib/catalog";
import { useCart } from "../store/CartProvider";
import FavoriteButton from "../store/FavoriteButton";
import demo from "../store/demo.module.css";
import store from "../store/store.module.css";
import styles from "./home.module.css";

export default function CatalogShowcase() {
  const { add, setOpen } = useCart();

  return (
    <section id="catalogo" className={store.section} aria-labelledby="home-catalog-title">
      <div className={store.wrap}>
        <div className={styles.showcaseHead}>
          <div>
            <h2 id="home-catalog-title" className="heading-2">
              Accesorios para el escritorio
            </h2>
            <p className={`${store.sectionLead} ${store.muted} body-3`}>
              El hub USB-C UH6120C y dos complementos para tu escritorio Mac.
            </p>
          </div>
          <Link href="/productos" className={store.inlineLink}>
            Ver todo el catálogo
          </Link>
        </div>

        <ul className={styles.showcaseGrid}>
          {STORE_PRODUCTS.map((product) => {
            const cover = product.images[0];
            return (
          <li key={product.id} className={`${demo.productCard} ${styles.homeProductCard}`}>
                <Link href={product.path} className={demo.mediaFrame} aria-label={product.title}>
                  <img
                className={`${demo.heroPhoto} ${styles.homeProductPhoto}`}
                    src={cover.src}
                    alt={cover.alt}
                    width={400}
                    height={300}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                  />
                </Link>
                <div className={demo.cardBody}>
                  <div className={demo.cardMetaRow}>
                    <p className={`${store.muted} caption-2`}>{product.category}</p>
                    <FavoriteButton productId={product.id} productTitle={product.title} />
                  </div>
                  <h3 className="heading-6">
                    <Link href={product.path} className={demo.cardTitleLink}>
                      {product.title}
                    </Link>
                  </h3>
                  <p className={`${store.muted} body-6`}>{product.summary}</p>
                </div>
                <div className={demo.cardFooter}>
                  <p className={demo.price}>{formatCLP(product.price)}</p>
                  <div className={demo.orderActions}>
                    <button
                      type="button"
                      className={store.textAction}
                      onClick={() => {
                        add(product.id);
                        setOpen(true);
                      }}
                    >
                      Agregar
                    </button>
                    <Link href={product.path} className={store.inlineLink}>
                      Ver ficha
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
