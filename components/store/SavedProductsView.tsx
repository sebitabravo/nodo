"use client";

import Link from "next/link";
import { PRODUCT, STORE_PRODUCTS, formatCLP } from "@/lib/catalog";
import { useCart } from "./CartProvider";
import FavoriteButton, { useFavorites } from "./FavoriteButton";
import styles from "./demo.module.css";
import store from "./store.module.css";

export default function SavedProductsView() {
  const { ids } = useFavorites();
  const { add, setOpen } = useCart();

  const savedProducts = STORE_PRODUCTS.filter((product) => ids.includes(product.id));

  return (
    <section className={styles.page} aria-labelledby="saved-title">
      <nav aria-label="Ruta" className={`${store.crumbs} caption-2`}>
        <Link href="/">Inicio</Link>
        <span aria-hidden="true">/</span>
        <Link href="/pedidos">Mis pedidos</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Guardados</span>
      </nav>

      <header className={styles.pageHeader}>
        <h1 id="saved-title" className="heading-2">
          Productos guardados
        </h1>
        <p className={`${styles.lead} body-3`}>
          Guarda el hub o los complementos que quieras comparar antes de confirmar tu pedido.
        </p>
      </header>

      <div className={styles.orderActions}>
        <Link href="/pedidos" className={store.inlineLink}>
          Mis pedidos
        </Link>
        <Link href="/direcciones" className={store.inlineLink}>
          Mis direcciones
        </Link>
        <Link href="/productos" className={store.inlineLink}>
          Explorar catálogo
        </Link>
      </div>

      {savedProducts.length === 0 ? (
        <div className={styles.emptyBox}>
          <p className="body-3">Todavía no has guardado productos.</p>
          <p className="body-6">
            Usa el botón Guardar en el catálogo o en cualquier ficha para armar tu lista rápida.
          </p>
          <div className={styles.orderActions}>
            <Link href={PRODUCT.path} className={`${store.button} button-md`}>
              Ver el {PRODUCT.brand} {PRODUCT.model}
            </Link>
            <Link href="/productos" className={store.inlineLink}>
              Ver todo el catálogo
            </Link>
          </div>
        </div>
      ) : (
        <ul className={styles.products}>
          {savedProducts.map((product) => {
            const cover = product.images[0];
            return (
              <li key={product.id} className={styles.productCard}>
                <Link href={product.path} className={styles.mediaFrame} aria-label={product.title}>
                  <img
                    className={styles.heroPhoto}
                    src={cover.src}
                    alt={cover.alt}
                    width={400}
                    height={300}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                  />
                </Link>
                <div className={styles.cardBody}>
                  <div className={styles.cardMetaRow}>
                    <p className={`${store.muted} caption-2`}>{product.category}</p>
                    <FavoriteButton productId={product.id} productTitle={product.title} />
                  </div>
                  <h2 className="heading-6">
                    <Link href={product.path} className={styles.cardTitleLink}>
                      {product.title}
                    </Link>
                  </h2>
                  <p className={`${store.muted} body-6`}>{product.summary}</p>
                </div>
                <div className={styles.cardFooter}>
                  <p className={styles.price}>{formatCLP(product.price)}</p>
                  <div className={styles.orderActions}>
                    <button
                      type="button"
                      className={store.textAction}
                      onClick={() => {
                        add(product.id);
                        setOpen(true);
                      }}
                    >
                      Agregar al carro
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
      )}
    </section>
  );
}
