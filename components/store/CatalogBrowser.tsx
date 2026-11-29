"use client";

import Link from "next/link";
import { useDeferredValue, useEffect, useState } from "react";
import { PRODUCT, STORE_PRODUCTS, formatCLP } from "@/lib/catalog";
import { registerDynamicProducts } from "@/lib/cart";
import { fetchProductsDedup } from "@/lib/client-cache";
import { useCart } from "./CartProvider";
import FavoriteButton, { useFavorites } from "./FavoriteButton";
import { TestLabel } from "./ui";
import styles from "./demo.module.css";
import store from "./store.module.css";

interface CatalogItem {
  id: string;
  path: string;
  title: string;
  summary: string;
  price: number;
  category: string;
  imageUrl: string;
  imageAlt: string;
  stock?: number;
}

const BASE_ITEMS: CatalogItem[] = STORE_PRODUCTS.map((p) => ({
  id: p.id,
  path: p.path,
  title: p.title,
  summary: p.summary,
  price: p.price,
  category: p.category,
  imageUrl: p.images[0].src,
  imageAlt: p.images[0].alt,
}));

const BASE_CATEGORIES: string[] = [...new Set(BASE_ITEMS.map((product) => product.category))];

export default function CatalogBrowser() {
  const { add, setOpen } = useCart();
  const { ids: savedIds } = useFavorites();
  const [items, setItems] = useState<CatalogItem[]>(BASE_ITEMS);
  const [categoryNames, setCategoryNames] = useState<string[]>(BASE_CATEGORIES);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Todas");
  const [sort, setSort] = useState("featured");
  const [urlHydrated, setUrlHydrated] = useState(false);

  // Hidrata filtros desde la URL (?q=, ?categoria=, ?orden=) para que los enlaces compartidos conserven el estado.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initialQuery = params.get("q");
    const initialCat = params.get("categoria");
    const initialSort = params.get("orden");
    if (initialQuery) setQuery(initialQuery);
    if (initialCat) setCategory(initialCat);
    if (initialSort === "low" || initialSort === "high" || initialSort === "featured") setSort(initialSort);
    setUrlHydrated(true);
  }, []);

  useEffect(() => {
    if (!urlHydrated) return;
    const params = new URLSearchParams(window.location.search);
    if (query.trim()) params.set("q", query.trim());
    else params.delete("q");
    if (category !== "Todas") params.set("categoria", category);
    else params.delete("categoria");
    if (sort !== "featured") params.set("orden", sort);
    else params.delete("orden");
    const qs = params.toString();
    const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    if (nextUrl !== `${window.location.pathname}${window.location.search}`) {
      window.history.replaceState(null, "", nextUrl);
    }
  }, [query, category, sort, urlHydrated]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchProductsDedup(),
      fetch("/api/categories").then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([prodList, catData]) => {
        if (!active) return;
        if (Array.isArray(prodList) && prodList.length > 0) {
          const mapped: CatalogItem[] = prodList.map((p) => ({
            id: p.id,
            path: p.path,
            title: p.title,
            summary: p.summary,
            price: p.price,
            category: p.categoryName,
            imageUrl: p.imageUrl,
            imageAlt: p.title,
            stock: p.stock,
          }));
          registerDynamicProducts(mapped);
          setItems(mapped);
        }
        if (Array.isArray(catData?.categories) && catData.categories.length > 0) {
          setCategoryNames(catData.categories.map((c: { name: string }) => c.name));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const deferredQuery = useDeferredValue(query);
  const categories = ["Todas", ...categoryNames, "Guardados"];
  const savedSet = new Set(savedIds);
  const term = deferredQuery.trim().toLocaleLowerCase("es-CL");
  const filtered = items.filter((product) => {
    const matchesCategory =
      category === "Todas" ||
      (category === "Guardados" ? savedSet.has(product.id) : product.category === category);
    const matchesTerm = `${product.title} ${product.category} ${product.summary}`
      .toLocaleLowerCase("es-CL")
      .includes(term);
    return matchesCategory && matchesTerm;
  });

  const products =
    sort === "low"
      ? filtered.toSorted((a, b) => a.price - b.price)
      : sort === "high"
        ? filtered.toSorted((a, b) => b.price - a.price)
        : filtered;

  return (
    <section className={styles.page} aria-labelledby="catalog-title">
      <nav aria-label="Ruta" className={`${store.crumbs} caption-2`}>
        <Link href="/">Inicio</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Catálogo</span>
      </nav>

      <header className={styles.pageHeader}>
        <h1 id="catalog-title" className="heading-2">
          Catálogo
        </h1>
        <p className={`${styles.lead} body-3`}>
          El hub USB-C principal con compatibilidad revisada por modelo de Mac y dos complementos de escritorio.
        </p>
      </header>

      <div className={styles.categoryChips} role="group" aria-label="Filtrar por categoría">
        {categories.map((item) => {
          const active = category === item;
          const label = item === "Guardados" ? `Guardados (${savedIds.length})` : item;
          return (
            <button
              key={item}
              type="button"
              className={styles.categoryChip}
              aria-pressed={active}
              data-active={active ? "" : undefined}
              onClick={() => setCategory(item)}
            >
              {label}
            </button>
          );
        })}
      </div>

      <div className={styles.filters}>
        <label className="body-4">
          Buscar
          <input
            type="search"
            enterKeyHint="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Hub, soporte o HDMI"
          />
        </label>
        <label className="body-4">
          Categoría
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
        <label className="body-4">
          Ordenar
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="featured">Destacados</option>
            <option value="low">Menor precio</option>
            <option value="high">Mayor precio</option>
          </select>
        </label>
      </div>

      <p className={`${styles.countLine} ${store.muted} caption-2`} role="status">
        {products.length} {products.length === 1 ? "producto" : "productos"}
      </p>

      {products.length === 0 ? (
        <div className={styles.emptyBox}>
          <p className="body-3">
            {category === "Guardados"
              ? "Todavía no has guardado productos."
              : "No encontramos productos con esos filtros."}
          </p>
          <button
            type="button"
            className={store.textAction}
            onClick={() => {
              setQuery("");
              setCategory("Todas");
            }}
          >
            Ver todos los productos
          </button>
        </div>
      ) : (
        <ul className={styles.products}>
          {products.map((product) => {
            const isHero = product.id === PRODUCT.id;
            return (
              <li key={product.id} className={styles.productCard}>
                <Link href={product.path} prefetch={false} className={styles.mediaFrame} aria-label={product.title}>
                  <img
                    className={styles.heroPhoto}
                    src={product.imageUrl}
                    alt={product.imageAlt}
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
                    <Link href={product.path} prefetch={false} className={styles.cardTitleLink}>
                      {product.title}
                    </Link>
                  </h2>
                  <p className={`${store.muted} body-6`}>{product.summary}</p>
                  {isHero && (
                    <div>
                      <TestLabel state="spec" />
                    </div>
                  )}
                </div>

                <div className={styles.cardFooter}>
                  <p className={styles.price}>{formatCLP(product.price)}</p>
                  <div className={styles.orderActions}>
                    <button
                      type="button"
                      className={store.textAction}
                      aria-label={`Agregar ${product.title} al carro`}
                      onClick={() => {
                        add(product.id);
                        setOpen(true);
                      }}
                    >
                      Agregar
                    </button>
                    <Link href={product.path} prefetch={false} className={store.inlineLink} aria-label={`Ver ficha de ${product.title}`}>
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
