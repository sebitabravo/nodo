"use client";

import Link from "next/link";
import { useEffect } from "react";
import { PRODUCT } from "@/lib/catalog";
import { orderSnapshot, parseOrders, saveOrders } from "@/lib/demo-orders";
import styles from "@/components/store/demo.module.css";
import store from "@/components/store/store.module.css";

export default function FlowCancelView({
  orderId,
  reason,
}: {
  orderId?: string;
  reason?: string;
}) {
  useEffect(() => {
    if (!orderId) return;
    try {
      const orders = parseOrders(orderSnapshot());
      if (orders.some((o) => o.id === orderId)) {
        const paymentStatus = reason === "rejected" ? "rejected" : "annulled";
        saveOrders(
          orders.map((o) =>
            o.id === orderId ? { ...o, state: "Cancelado", paymentStatus } : o,
          ),
        );
      }
    } catch {
      // Sin almacenamiento local no bloquea la página.
    }
  }, [orderId, reason]);

  const title = reason === "rejected" ? "El pago fue rechazado por Flow" : "Pago cancelado";
  const description =
    reason === "rejected"
      ? "El medio de pago rechazó la operación. No se realizó ningún cargo y tu carro sigue intacto para intentar con otro medio."
      : "No se realizó ningún cobro y tu carro sigue intacto. Puedes revisar tus productos o reintentar cuando quieras.";

  return (
    <main id="contenido" className={store.wrap}>
      <section className={styles.page} aria-labelledby="cancel-title">
        <nav aria-label="Ruta" className={`${store.crumbs} caption-2`}>
          <Link href="/">Inicio</Link>
          <span aria-hidden="true">/</span>
          <Link href="/carro">Carro</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Pago cancelado</span>
        </nav>

        <header className={styles.pageHeader}>
          <h1 id="cancel-title" className="heading-2">
            {title}
          </h1>
          <p className={`${styles.lead} body-3`}>
            {orderId ? `Orden ${orderId}. ` : ""}
            {description}
          </p>
        </header>

        <div className={styles.orderActions}>
          <Link href="/checkout" className={`${store.button} button-md`}>
            Reintentar con Flow
          </Link>
          <Link href="/carro" className={store.inlineLink}>
            Volver al carro
          </Link>
          <Link href={PRODUCT.path} className={store.inlineLink}>
            Ver el {PRODUCT.brand} {PRODUCT.model}
          </Link>
        </div>
      </section>
    </main>
  );
}
