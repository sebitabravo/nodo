import type { Metadata } from "next";
import Link from "next/link";
import styles from "@/components/product/product.module.css";
import store from "@/components/store/store.module.css";
import BuyBar from "@/components/product/BuyBar";
import Gallery from "@/components/product/Gallery";
import ProductMediaShowcase from "@/components/product/ProductMediaShowcase";
import AddToCart from "@/components/store/AddToCart";
import Faq from "@/components/store/Faq";
import { Suspense } from "react";
import { MacPickerSkeleton } from "@/components/store/compat-ui";
import PreselectedMacPicker from "@/components/store/PreselectedMacPicker";
import { PriceLine, SourceNote, Tag } from "@/components/store/ui";
import { ACCESSORIES, BOX, GALLERY, PORTS, PRODUCT, REFERENCE_PRICE, formatCLP } from "@/lib/catalog";
import demo from "@/components/store/demo.module.css";
import { COMPAT_FAQ } from "@/lib/content";
import { REVIEWS, verifiedReviews } from "@/lib/reviews";
import { STOCK, stockMessage, type StockMessage } from "@/lib/stock";

export const metadata: Metadata = {
  title: PRODUCT.title,
  description: `${PRODUCT.summary} Compatibilidad revisada por modelo de Mac, con la fuente de cada dato.`,
};

const BENEFITS = [
  "Un monitor externo hasta 4K a 60 Hz por HDMI.",
  "Red cableada de 1 Gbps sin instalar drivers.",
  "Carga tu Mac mientras usas el hub, con tu propio cargador USB-C.",
  "Tres puertos USB de 5 Gbps para discos, teclado y mouse.",
] as const;

function StockTag({ tone }: { tone: Exclude<StockMessage["tone"], "pending"> }) {
  return <Tag state={tone === "ok" ? "spec" : "limit"}>{tone === "ok" ? "Disponible" : "Sin stock"}</Tag>;
}

export default function ProductPage() {
  const stock = stockMessage(STOCK);
  const reviews = verifiedReviews(REVIEWS);

  // Datos estructurados preparados para fichas gratuitas de Google y catálogo estructurado (sin reseñas inventadas).
  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: PRODUCT.title,
    description: PRODUCT.summary,
    brand: { "@type": "Brand", name: PRODUCT.brand },
    model: PRODUCT.model,
    sku: PRODUCT.id,
    image: GALLERY.map((img) => img.src),
    offers: {
      "@type": "Offer",
      url: PRODUCT.path,
      priceCurrency: "CLP",
      price: PRODUCT.price,
      availability: STOCK.status === "unavailable" ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@type": "Organization", name: "NODO" },
    },
  };

  return (
    <main id="contenido" className={store.wrap}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }} />
      <nav aria-label="Ruta" className={`${store.crumbs} caption-2`}>
        <Link href="/">Inicio</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{PRODUCT.title}</span>
      </nav>

      <div className={styles.top}>
        {/* 1. Fotos, inspección 3D interactiva y video referencial de escritorio */}
        <div className={styles.media}>
          <Gallery images={GALLERY} />
          <ProductMediaShowcase />
        </div>
        <div className={`${styles.buyColumn} ${store.riseChildren}`}>
          <h1 className={`${styles.beatTitle} heading-3`}>{PRODUCT.title}</h1>
          <p className={`${styles.beatTitle} ${styles.summary} body-3`}>{PRODUCT.summary}</p>

          <div className={styles.beatPrice}>
            <PriceLine />
            {/* 8. Anclaje veraz con el precio público de referencia */}
            <p className={`${styles.anchor} caption-2`}>
              Precio público de referencia: {formatCLP(REFERENCE_PRICE.amount)} por {REFERENCE_PRICE.method} en{" "}
              {REFERENCE_PRICE.store}, según {REFERENCE_PRICE.source} del {REFERENCE_PRICE.reviewed}. No compara el
              despacho.
            </p>
          </div>

          {/* 6. Un solo botón principal de compra */}
          <div id="ficha-cta" className={styles.cta}>
            <AddToCart showQty showFavorite />
          </div>

          {/* 4. El selector. El envoltorio entra una vez; el cambio de esqueleto a selector no se anima. */}
          <div className={styles.beatPicker}>
            <Suspense fallback={<MacPickerSkeleton />}>
              <PreselectedMacPicker id="ficha-mac" />
            </Suspense>
          </div>

          {/* 3. Datos confirmados: stock real cuando esté conectado, despacho y garantía legal */}
          <dl className={`${styles.facts} body-6`}>
            {stock.tone !== "pending" && (
              <div>
                <dt className="body-4">Stock</dt>
                <dd>
                  <StockTag tone={stock.tone} /> {stock.text}
                </dd>
              </div>
            )}
            <div>
              <dt className="body-4">Despacho</dt>
              <dd>El costo estimado de despacho aparece en el carro y al finalizar la compra.</dd>
            </div>
            <div>
              <dt className="body-4">Garantía</dt>
              <dd>6 meses de garantía legal: eliges devolución, cambio o reparación.</dd>
            </div>
          </dl>

          <ul className={`${styles.benefits} body-3`}>
            {BENEFITS.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
          <p className={`${styles.benefitsNote} caption-2`}>Cifras máximas del fabricante, sin probar en Mac todavía.</p>
        </div>
      </div>

      <section className={store.section} aria-labelledby="ports-title">
        <h2 id="ports-title" className="heading-4">
          Cada puerto, con su función y su límite
        </h2>
        <dl className={styles.ports}>
          {PORTS.map((port) => (
            <div key={port.id} className={styles.port}>
              <dt className="title-2">{port.name}</dt>
              <dd className="body-3">{port.use}</dd>
              <dd className={`${styles.portLimit} body-6`}>{port.limit}</dd>
              <dd>
                <SourceNote source={port.source} />
              </dd>
            </div>
          ))}
        </dl>
        <p className={`${styles.build} body-6`}>{PRODUCT.build}</p>
      </section>

      <section className={store.section} aria-labelledby="box-title">
        <h2 id="box-title" className="heading-4">
          Qué trae la caja
        </h2>
        <div className={styles.box}>
          <div>
            <p className="body-4">Incluye</p>
            <ul className="body-3">
              {BOX.included.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div>
            <p className="body-4">No incluye</p>
            <ul className="body-3">
              {BOX.excluded.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
        <SourceNote source={BOX.source} />
      </section>

      {reviews.length > 0 && (
        <section className={store.section} aria-labelledby="reviews-title">
          <h2 id="reviews-title" className="heading-4">Reseñas de compradores verificados</h2>
          <ul className={styles.reviews}>
            {reviews.map((review) => (
              <li key={`${review.author}-${review.date}`}>
                <p className="body-1">{review.author}</p>
                <p className="caption-2">{review.date} · compra verificada</p>
                <p className="body-3">{review.text}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={store.section} aria-labelledby="complements-title">
        <h2 id="complements-title" className="heading-4">
          Complementos de escritorio
        </h2>
        <ul className={demo.suggestionList} style={{ marginTop: "var(--s-4)" }}>
          {ACCESSORIES.map((item) => (
            <li key={item.id} className={demo.suggestionRow}>
              <div className={demo.suggestionInfo}>
                <img
                  className={`${demo.suggestionThumb} ${store.photo}`}
                  src={item.images[0].src}
                  alt=""
                  width={56}
                  height={56}
                  loading="lazy"
                />
                <div>
                  <p className="body-4">
                    <Link href={item.path}>{item.title}</Link>
                  </p>
                  <p className={`${store.muted} caption-2`}>{item.summary}</p>
                </div>
              </div>
              <div className={demo.orderActions}>
                <span className={`${store.amount} body-5`}>{formatCLP(item.price)}</span>
                <Link href={item.path} className={store.inlineLink}>
                  Ver ficha
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* 7. Preguntas de compatibilidad */}
      <section className={store.section} aria-labelledby="faq-title">
        <h2 id="faq-title" className="heading-4">
          Preguntas de compatibilidad
        </h2>
        <Faq items={COMPAT_FAQ} />
      </section>

      <BuyBar targetId="ficha-cta" />
    </main>
  );
}
