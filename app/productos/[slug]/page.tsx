import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import Gallery from "@/components/product/Gallery";
import ProductMediaShowcase from "@/components/product/ProductMediaShowcase";
import AddToCart from "@/components/store/AddToCart";
import styles from "@/components/store/demo.module.css";
import store from "@/components/store/store.module.css";
import { ACCESSORIES, PRODUCT, STORE_PRODUCTS, formatCLP, type GalleryImage } from "@/lib/catalog";
import { getProductBySlugOrId } from "@/lib/catalog-service";

// Deduplica la lectura en Neon entre generateMetadata() y el render de la página en la misma petición.
const getCachedProduct = cache((slug: string) => getProductBySlugOrId(slug));

export const dynamicParams = true;

export function generateStaticParams() {
  return ACCESSORIES.map(({ id }) => ({ slug: id }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const staticProd = ACCESSORIES.find((item) => item.id === slug);
  if (staticProd) {
    return {
      title: staticProd.title,
      description: `${staticProd.summary} ${formatCLP(staticProd.price)} IVA incluido en NODO.`,
    };
  }
  const dynamicProd = await getCachedProduct(slug);
  if (!dynamicProd) return { title: "Producto no encontrado" };
  return {
    title: dynamicProd.title,
    description: `${dynamicProd.summary} ${formatCLP(dynamicProd.price)} IVA incluido en NODO.`,
  };
}

const ACCESSORY_NOTES: Record<string, { compat: string; detail: string; specs: readonly string[] }> = {
  "soporte-aluminio": {
    compat: "Encaja con MacBook Air y MacBook Pro; no aplica a Mac mini ni iMac.",
    detail: "Eleva la pantalla del notebook y despeja espacio bajo el equipo para el hub y sus cables.",
    specs: [
      "Estructura abierta de aluminio anodizado con apoyo antideslizante.",
      "Deja libre el espacio inferior para ubicar el hub y ordenar los cables.",
      "Compatible con notebooks de 13 a 16 pulgadas.",
    ],
  },
  "cable-hdmi": {
    compat: "Conecta el puerto HDMI del TP-Link UH6120C con tu monitor o televisor.",
    detail: "El hub no incluye cable HDMI en la caja; este complemento resuelve la conexión en 2 metros.",
    specs: [
      "Largo de 2 metros con malla trenzada flexible.",
      "Conectores HDMI macho a macho para monitor externo o TV.",
      "Complemento directo para el puerto HDMI del TP-Link UH6120C.",
    ],
  },
};

export default async function AccessoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const staticProd = ACCESSORIES.find((item) => item.id === slug);
  const dynamicProd = staticProd ? null : await getCachedProduct(slug);
  if (!staticProd && !dynamicProd) notFound();

  const product: {
    id: string;
    title: string;
    summary: string;
    description: string;
    price: number;
    category: string;
    images: readonly GalleryImage[];
  } = staticProd
    ? {
        id: staticProd.id,
        title: staticProd.title,
        summary: staticProd.summary,
        description: ACCESSORY_NOTES[staticProd.id]?.detail ?? staticProd.summary,
        price: staticProd.price,
        category: staticProd.category,
        images: staticProd.images,
      }
    : {
        id: dynamicProd!.id,
        title: dynamicProd!.title,
        summary: dynamicProd!.summary,
        description: dynamicProd!.description || dynamicProd!.summary,
        price: dynamicProd!.price,
        category: dynamicProd!.categoryName,
        images: [{ src: dynamicProd!.imageUrl, alt: dynamicProd!.title }],
      };

  const notes = ACCESSORY_NOTES[product.id];
  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.summary,
    sku: product.id,
    image: product.images.map((img) => img.src),
    offers: {
      "@type": "Offer",
      url: `/productos/${slug}`,
      priceCurrency: "CLP",
      price: product.price,
      availability:
        dynamicProd && dynamicProd.stock <= 0 ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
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
        <Link href="/productos">Catálogo</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{product.title}</span>
      </nav>

      <section className={styles.page} aria-labelledby="accessory-title">
        <div className={styles.accessoryLayout}>
          <div className={styles.accessoryGallery}>
            <Gallery images={product.images} />
            {(product.id === "soporte-aluminio" || product.id === "cable-hdmi") && (
              <ProductMediaShowcase productId={product.id} />
            )}
          </div>

          <div className={styles.accessoryInfo}>
            <p className={`${store.muted} caption-2`}>{product.category}</p>
            <h1 id="accessory-title" className="heading-3">
              {product.title}
            </h1>
            <p className={`${styles.lead} body-3`}>{product.summary}</p>
            {notes && <p className="body-6">{notes.detail}</p>}

            <p className={store.price}>
              <span className={store.priceValue}>{formatCLP(product.price)}</span>
              <span className={store.priceNote}>IVA incluido. Despacho estimado en el carro.</span>
            </p>

            <AddToCart productId={product.id} showQty showFavorite />

            <dl className={`${styles.accessoryFacts} body-6`}>
              {notes && (
                <div>
                  <dt className="body-4">Compatibilidad</dt>
                  <dd>{notes.compat}</dd>
                </div>
              )}
              <div>
                <dt className="body-4">Despacho</dt>
                <dd>El costo estimado de despacho aparece en el carro y al finalizar la compra.</dd>
              </div>
              <div>
                <dt className="body-4">Garantía</dt>
                <dd>6 meses de garantía legal y 10 días de retracto desde la recepción.</dd>
              </div>
            </dl>

            {notes && (
              <ul className={`${styles.specBullets} body-6`}>
                {notes.specs.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            )}

            <div className={styles.orderActions}>
              <Link href={PRODUCT.path} className={store.inlineLink}>
                Ver hub {PRODUCT.brand} {PRODUCT.model}
              </Link>
              <Link href="/compatibilidad" className={store.inlineLink}>
                ¿Funciona con mi Mac?
              </Link>
              <Link href="/productos" className={store.inlineLink}>
                Volver al catálogo
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className={store.section} aria-labelledby="related-title">
        <h2 id="related-title" className="heading-5">
          También en el catálogo
        </h2>
        <ul className={styles.suggestionList} style={{ marginTop: "var(--s-4)" }}>
          {STORE_PRODUCTS.filter((item) => item.id !== product.id).map((item) => (
            <li key={item.id} className={styles.suggestionRow}>
              <div className={styles.suggestionInfo}>
                <img
                  className={`${styles.suggestionThumb} ${store.photo}`}
                  src={item.images[0].src}
                  alt=""
                  width={56}
                  height={56}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                />
                <div>
                  <p className="body-4">
                    <Link href={item.path}>{item.title}</Link>
                  </p>
                  <p className={`${store.muted} caption-2`}>{item.summary}</p>
                </div>
              </div>
              <div className={styles.orderActions}>
                <span className={`${store.amount} body-5`}>{formatCLP(item.price)}</span>
                <Link href={item.path} className={store.inlineLink}>
                  Ver ficha
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
