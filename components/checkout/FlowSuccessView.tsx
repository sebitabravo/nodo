"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "@/components/store/CartProvider";
import type { PaymentEnvironment } from "@/lib/demo-orders";
import { orderSnapshot, parseOrders, saveOrders } from "@/lib/demo-orders";
import type { EmailTemplate } from "@/lib/emails";
import styles from "./checkout.module.css";
import store from "@/components/store/store.module.css";

export default function FlowSuccessView({
  orderId,
  flowOrder,
  paymentEnvironment,
}: {
  orderId: string;
  flowOrder?: string;
  paymentEnvironment?: PaymentEnvironment;
}) {
  const { clear } = useCart();
  const [emailPreview, setEmailPreview] = useState<EmailTemplate | null>(null);

  useEffect(() => {
    clear();
    if (!orderId) return;
    try {
      const orders = parseOrders(orderSnapshot());
      if (orders.some((o) => o.id === orderId)) {
        saveOrders(
          orders.map((o) =>
            o.id === orderId
              ? { ...o, state: "Confirmado", paymentStatus: "paid", flowOrder: flowOrder || o.flowOrder }
              : o,
          ),
        );
      }
      const rawEmail = window.sessionStorage.getItem(`nodo-email-${orderId}`);
      if (rawEmail) {
        setEmailPreview(JSON.parse(rawEmail) as EmailTemplate);
      }
    } catch {
      // Sin almacenamiento local la confirmación sigue visible.
    }
  }, [orderId, flowOrder, clear]);

  return (
    <main id="contenido" className={`${store.wrap} ${styles.done}`}>
      <ol className={`${styles.stepper} caption-2`} aria-label="Pasos de compra">
        <li data-state="done">1. Entrega</li>
        <li data-state="done">2. Pago (Flow)</li>
        <li data-state="current">3. Confirmación</li>
      </ol>

      <h1 className={`${styles.orderTitle} ${store.reveal} heading-3`}>Pago confirmado con Flow</h1>
      <p className={`${styles.notice} ${store.rise} body-3`}>
        Tu pedido <span className={styles.orderCode}>{orderId || "NODO"}</span>
        {flowOrder ? ` (Orden Flow ${flowOrder})` : ""} quedó registrado.
        {paymentEnvironment === "demo" && " El pago se confirmó en el simulador de NODO, sin cobro."}
        {paymentEnvironment === "sandbox" && " Flow Sandbox confirmó este pago de prueba, sin cobro real."}
        {(paymentEnvironment === "production" || !paymentEnvironment) && " Flow confirmó el pago."}
      </p>

      {orderId && (
        <Link
          className={`${store.button} ${store.rise} ${styles.doneCta} button-md`}
          href={`/pedidos/${encodeURIComponent(orderId)}`}
        >
          Ver comprobante del pedido
        </Link>
      )}
      <Link className={`${store.inlineLink} ${store.rise}`} href="/pedidos">
        Ver todos mis pedidos
      </Link>

      {emailPreview && (
        <details className={`${styles.emailPreview} ${store.rise}`}>
          <summary className="body-4">Vista previa del correo de confirmación</summary>
          <p className={`${styles.emailSubject} caption-2`}>
            <strong>Asunto:</strong> {emailPreview.subject}
          </p>
          <pre className={styles.emailBody}>{emailPreview.body}</pre>
        </details>
      )}

      <Link className={`${store.inlineLink} ${store.rise} ${styles.doneLink}`} href="/">
        Volver al inicio
      </Link>
    </main>
  );
}
