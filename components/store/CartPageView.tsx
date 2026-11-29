"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useCart } from "./CartProvider";
import CartTotals from "./CartTotals";
import QtyStepper from "./QtyStepper";
import { PRODUCT, STORE_PRODUCTS, formatCLP, productThumb } from "@/lib/catalog";
import { productInfo, unitsLabel } from "@/lib/cart";
import {
  ORDER_CHANGE,
  demoInventory,
  orderSnapshot,
  parseOrders,
  parseStockOverrides,
  stockOverrideSnapshot,
} from "@/lib/demo-orders";
import { PLAN } from "@/lib/economics";
import styles from "./demo.module.css";
import store from "./store.module.css";
import cartStyles from "./cart.module.css";

function subscribeInventory(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(ORDER_CHANGE, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(ORDER_CHANGE, callback);
  };
}

export default function CartPageView() {
  const { lines, count, subtotal, ready, add, setQty, remove, clear } = useCart();
  const localOrders = parseOrders(useSyncExternalStore(subscribeInventory, orderSnapshot, () => "[]"));
  const localOverrides = parseStockOverrides(useSyncExternalStore(subscribeInventory, stockOverrideSnapshot, () => "{}"));
  const [remoteInventory, setRemoteInventory] = useState<Record<string, number> | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/inventory")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.inventory && typeof data.inventory === "object") {
          setRemoteInventory(data.inventory);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (!ready) {
    return (
      <section className={styles.page}>
        <p className={`${store.muted} body-3`} aria-busy="true">
          Cargando tu carro…
        </p>
      </section>
    );
  }

  const inventory = remoteInventory ?? demoInventory(localOrders, localOverrides);
  const stockIssues = lines
    .map((line) => {
      const available = inventory[line.productId];
      if (typeof available !== "number" || line.qty <= available) return null;
      return { productId: line.productId, available, requested: line.qty };
    })
    .filter((entry): entry is { productId: string; available: number; requested: number } => entry !== null);

  const inCartIds = new Set(lines.map((l) => l.productId));
  const suggestions = STORE_PRODUCTS.filter((p) => !inCartIds.has(p.id));

  return (
    <section className={styles.page} aria-labelledby="cart-page-title">
      <nav aria-label="Ruta" className={`${store.crumbs} caption-2`}>
        <Link href="/">Inicio</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Carro</span>
      </nav>

      <header className={styles.pageHeader}>
        <h1 id="cart-page-title" className="heading-2">
          Tu carro
        </h1>
        <p className={`${styles.lead} body-3`}>
          {lines.length === 0
            ? "Todavía no agregas productos a tu carro."
            : `${unitsLabel(count)} · IVA incluido · despacho estimado aparte.`}
        </p>
      </header>

      {lines.length === 0 ? (
        <div className={styles.emptyBox}>
          <p className="body-3">Revisa si el hub funciona con tu Mac o explora el catálogo para armar tu pedido.</p>
          <div className={styles.orderActions}>
            <Link href={PRODUCT.path} className={`${store.button} button-md`}>
              Ver {PRODUCT.brand} {PRODUCT.model}
            </Link>
            <Link href="/productos" className={store.inlineLink}>
              Explorar catálogo
            </Link>
            <Link href="/compatibilidad" className={store.inlineLink}>
              ¿Funciona con mi Mac?
            </Link>
          </div>
        </div>
      ) : (
        <div className={styles.cartGrid}>
          <div className={styles.cartMain}>
            {stockIssues.length > 0 && (
              <div className={styles.alert} role="alert">
                {stockIssues.map((issue) => {
                  const info = productInfo(issue.productId);
                  return (
                    <div key={issue.productId} className={styles.orderActions}>
                      <span className="body-6">
                        <strong>{info?.title ?? issue.productId}</strong>: pediste {issue.requested}, pero quedan{" "}
                        {unitsLabel(issue.available)}.
                      </span>
                      <button
                        type="button"
                        className={store.textAction}
                        onClick={() => {
                          if (issue.available > 0) setQty(issue.productId, issue.available);
                          else remove(issue.productId);
                        }}
                      >
                        {issue.available > 0 ? `Ajustar a ${unitsLabel(issue.available)}` : "Quitar agotado"}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
            <ul className={styles.cartLines}>
              {lines.map((line) => {
                const info = productInfo(line.productId);
                if (!info) return null;
                const thumbSrc = info.imageUrl ?? productThumb(line.productId).src;
                return (
                  <li key={line.productId} className={cartStyles.line}>
                    <img
                      className={`${cartStyles.thumb} ${store.photo}`}
                      src={thumbSrc}
                      alt=""
                      width={64}
                      height={64}
                      referrerPolicy="no-referrer"
                    />
                    <div className={cartStyles.lineBody}>
                      <p className="body-4">
                        <Link href={info.path}>{info.title}</Link>
                      </p>
                      <p className={`${cartStyles.unit} caption-2`}>{formatCLP(info.price)} c/u</p>
                      <div className={cartStyles.lineActions}>
                        <QtyStepper
                          label={info.title}
                          value={line.qty}
                          onChange={(qty) => setQty(line.productId, qty)}
                        />
                        <button type="button" className={store.textAction} onClick={() => remove(line.productId)}>
                          Quitar
                        </button>
                      </div>
                    </div>
                    <p className={`${cartStyles.lineTotal} body-4`}>{formatCLP(info.price * line.qty)}</p>
                  </li>
                );
              })}
            </ul>

            <div className={styles.orderActions}>
              <Link href="/productos" className={store.inlineLink}>
                Seguir comprando
              </Link>
              <button type="button" className={store.textAction} onClick={clear}>
                Vaciar carro
              </button>
            </div>

            {suggestions.length > 0 && (
              <section className={styles.suggestions} aria-labelledby="cart-suggestions-title">
                <h2 id="cart-suggestions-title" className="heading-6">
                  Completa tu escritorio
                </h2>
                <ul className={styles.suggestionList}>
                  {suggestions.map((item) => (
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
                        <button type="button" className={store.textAction} onClick={() => add(item.id)}>
                          Agregar
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          <aside className={styles.summaryCard} aria-labelledby="cart-summary-title">
            <h2 id="cart-summary-title" className="heading-6">
              Resumen de compra
            </h2>
            <CartTotals subtotal={subtotal} count={count} shipping={PLAN.shippingReference} />
            <Link href="/checkout" className={`${store.button} ${styles.fullWidth} button-md`}>
              Finalizar compra · {formatCLP(subtotal + PLAN.shippingReference)}
            </Link>
            <p className={`${store.muted} caption-2`}>
              Pago protegido por Flow · Despacho referencial desde $4.000 según región · Garantía legal 6 meses · Retracto 10 días.
            </p>
          </aside>
        </div>
      )}
    </section>
  );
}
