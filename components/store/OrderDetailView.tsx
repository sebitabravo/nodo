"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import { PRODUCT, STORE_PRODUCTS, formatCLP } from "@/lib/catalog";
import {
  AFTERSALES_CHANGE,
  aftersalesKindLabel,
  aftersalesSnapshot,
  parseAftersales,
  remedyLabel,
  saveAftersales,
  type AftersalesCase,
  type AftersalesKind,
  type WarrantyRemedy,
} from "@/lib/aftersales";
import {
  ORDER_CHANGE,
  ORDER_STATES,
  demoOrderDate,
  orderSnapshot,
  parseOrders,
  paymentMethodLabel,
  paymentStatusLabel,
  saveOrders,
  type DemoOrder,
} from "@/lib/demo-orders";
import { Tag, type TagState } from "./ui";
import styles from "./demo.module.css";
import store from "./store.module.css";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(ORDER_CHANGE, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(ORDER_CHANGE, callback);
  };
}

function stateToTag(state: DemoOrder["state"]): TagState {
  if (state === "Entregado") return "tested";
  if (state === "Cancelado") return "limit";
  if (state === "Preparando") return "pending";
  return "spec";
}

function subscribeAftersales(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(AFTERSALES_CHANGE, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(AFTERSALES_CHANGE, callback);
  };
}

export default function OrderDetailView({ orderId }: { orderId: string }) {
  const localOrders = parseOrders(useSyncExternalStore(subscribe, orderSnapshot, () => "[]"));
  const localCases = parseAftersales(useSyncExternalStore(subscribeAftersales, aftersalesSnapshot, () => "[]"));
  const [remoteOrder, setRemoteOrder] = useState<DemoOrder | null>(null);
  const [remoteCases, setRemoteCases] = useState<AftersalesCase[]>([]);
  const [backendMode, setBackendMode] = useState<"local" | "neon">("local");
  const [remoteChecked, setRemoteChecked] = useState(false);
  const [copied, setCopied] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [kind, setKind] = useState<AftersalesKind>("retracto");
  const [remedy, setRemedy] = useState<WarrantyRemedy>("devolucion");
  const [reason, setReason] = useState("");
  const [caseError, setCaseError] = useState<string | null>(null);
  const [caseSuccess, setCaseSuccess] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch(`/api/orders/${encodeURIComponent(orderId)}`).then((res) => (res.ok ? res.json() : null)),
      fetch(`/api/aftersales?orderId=${encodeURIComponent(orderId)}`).then((res) => (res.ok ? res.json() : null)),
    ])
      .then(([orderData, caseData]) => {
        if (!active) return;
        if (orderData?.order) {
          if (orderData.mode === "neon") setBackendMode("neon");
          setRemoteOrder(orderData.order);
        }
        if (Array.isArray(caseData?.cases)) {
          setRemoteCases(caseData.cases);
        }
        setRemoteChecked(true);
      })
      .catch(() => {
        if (active) setRemoteChecked(true);
      });
    return () => {
      active = false;
    };
  }, [orderId]);

  const order = remoteOrder ?? localOrders.find((entry) => entry.id === orderId) ?? null;
  const orderCases = [
    ...remoteCases,
    ...localCases.filter((c) => c.orderId === orderId && !remoteCases.some((r) => r.id === c.id)),
  ];

  async function submitAftersales(event: FormEvent) {
    event.preventDefault();
    if (!order) return;
    setCaseError(null);
    setCaseSuccess(null);
    if (reason.trim().length < 5) {
      setCaseError("Describe brevemente el motivo (mínimo 5 caracteres).");
      return;
    }

    try {
      const res = await fetch("/api/aftersales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: order.id, kind, remedy, reason }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.case) {
        setCaseError(data?.error ?? "No pudimos registrar la solicitud.");
        return;
      }
      const created: AftersalesCase = data.case;
      setRemoteCases((prev) => [created, ...prev]);
      try {
        saveAftersales([created, ...parseAftersales(aftersalesSnapshot()).filter((c) => c.id !== created.id)]);
      } catch {
        // Ignora bloqueo localStorage si Neon respondió.
      }
      setReason("");
      setCaseSuccess(`Solicitud ${created.id} registrada (${aftersalesKindLabel(created.kind)}).`);
    } catch {
      setCaseError("Error de red al enviar la solicitud.");
    }
  }

  async function cancelOrder() {
    if (!order || order.state !== "Confirmado") return;
    if (backendMode === "neon") {
      try {
        const res = await fetch(`/api/orders/${encodeURIComponent(order.id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ state: "Cancelado" }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          setCancelError(data?.error ?? "No pudimos cancelar el pedido.");
          return;
        }
        setRemoteOrder({ ...order, state: "Cancelado" });
        setCancelError(null);
      } catch {
        setCancelError("Error de red al cancelar el pedido.");
      }
      return;
    }

    try {
      saveOrders(parseOrders(orderSnapshot()).map((entry) => (entry.id === order.id ? { ...entry, state: "Cancelado" } : entry)));
      setCancelError(null);
    } catch {
      setCancelError("El navegador bloqueó el almacenamiento local.");
    }
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(orderId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  if (!order) {
    return (
      <section className={styles.page} aria-labelledby="order-detail-title">
        <nav aria-label="Ruta" className={`${store.crumbs} caption-2`}>
          <Link href="/">Inicio</Link>
          <span aria-hidden="true">/</span>
          <Link href="/pedidos">Mis pedidos</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{orderId}</span>
        </nav>

        <header className={styles.pageHeader}>
          <h1 id="order-detail-title" className="heading-2">
            {remoteChecked ? "Pedido no encontrado" : "Buscando pedido…"}
          </h1>
          <p className={`${styles.lead} body-3`}>
            {remoteChecked
              ? `No encontramos el pedido ${orderId} en este navegador ni en la base de datos.`
              : "Consultando el detalle del pedido."}
          </p>
        </header>

        <div className={styles.orderActions}>
          <Link href="/pedidos" className={`${store.button} button-md`}>
            Volver a mis pedidos
          </Link>
          <Link href={PRODUCT.path} className={store.inlineLink}>
            Ver el {PRODUCT.brand} {PRODUCT.model}
          </Link>
        </div>
      </section>
    );
  }

  const stepIndex = order.state === "Cancelado" ? -1 : ORDER_STATES.indexOf(order.state);

  return (
    <section className={styles.page} aria-labelledby="order-detail-title">
      <nav aria-label="Ruta" className={`${store.crumbs} caption-2 noPrint`}>
        <Link href="/">Inicio</Link>
        <span aria-hidden="true">/</span>
        <Link href="/pedidos">Mis pedidos</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{order.id}</span>
      </nav>

      <header className={styles.receiptHead}>
        <div className={styles.pageHeader}>
          <p className="caption-2">Comprobante de pedido</p>
          <h1 id="order-detail-title" className={`${styles.receiptCode} heading-3`}>
            {order.id}
          </h1>
          <p className={`${styles.orderDate} body-5`}>
            Registrado el {demoOrderDate.format(order.createdAt)}
          </p>
        </div>
        <span role="status">
          <Tag state={stateToTag(order.state)}>{order.state}</Tag>
        </span>
      </header>

      <div className={`${styles.orderActions} noPrint`}>
        <button type="button" className={store.textAction} onClick={copyCode}>
          {copied ? "Número copiado" : "Copiar número de pedido"}
        </button>
        <button type="button" className={store.textAction} onClick={() => window.print()}>
          Imprimir comprobante
        </button>
        <Link href="/pedidos" className={store.inlineLink}>
          Volver a mis pedidos
        </Link>
        <Link href="/operacion" className={store.inlineLink}>
          Gestionar en operación
        </Link>
        {order.state === "Confirmado" && (
          <button type="button" className={store.textAction} onClick={cancelOrder}>
            Cancelar pedido
          </button>
        )}
      </div>

      {cancelError && (
        <div className={styles.alert} role="alert">
          {cancelError}
        </div>
      )}

      <article className={styles.receiptCard}>
        {order.state !== "Cancelado" && (
          <ol className={`${styles.timeline} caption-2`} aria-label="Avance del pedido">
            {ORDER_STATES.map((st, idx) => (
              <li
                key={st}
                data-step={idx < stepIndex ? "done" : idx === stepIndex ? "current" : "upcoming"}
              >
                {st}
              </li>
            ))}
          </ol>
        )}

        <dl className={styles.receiptMeta}>
          <div>
            <dt className="caption-2">Medio de pago</dt>
            <dd className="body-5">
              {paymentMethodLabel(order.paymentMethod)} · {paymentStatusLabel(order.paymentStatus)}
              {order.flowOrder ? ` (${order.flowOrder})` : ""}
            </dd>
          </div>
          <div>
            <dt className="caption-2">Destino</dt>
            <dd className="body-5">{order.destination ?? "Despacho en Chile"}</dd>
          </div>
          {order.notes && (
            <div>
              <dt className="caption-2">Instrucciones</dt>
              <dd className="body-5">{order.notes}</dd>
            </div>
          )}
        </dl>

        <div className={styles.receiptSection}>
          <h2 className="heading-6">Productos</h2>
          <ul className={`${styles.orderItems} body-5`}>
            {order.items.map((item) => {
              const sku = STORE_PRODUCTS.find((product) => product.title === item.title);
              return (
                <li key={item.title}>
                  <span>
                    {item.qty} ×{" "}
                    {sku ? (
                      <Link href={sku.path} className={store.inlineLink}>
                        {item.title}
                      </Link>
                    ) : (
                      item.title
                    )}{" "}
                    <span className={`${store.muted} caption-2`}>({formatCLP(item.price)} c/u)</span>
                  </span>
                  <span className={store.amount}>{formatCLP(item.price * item.qty)}</span>
                </li>
              );
            })}
          </ul>
        </div>

        <dl className={styles.receiptTotals}>
          <div>
            <dt className="body-5">Subtotal</dt>
            <dd className={`${store.amount} body-5`}>{formatCLP(order.subtotal)}</dd>
          </div>
          <div>
            <dt className="body-5">Despacho estimado</dt>
            <dd className={`${store.amount} body-5`}>{formatCLP(order.shipping)}</dd>
          </div>
          <div className={styles.receiptGrandTotal}>
            <dt className="body-4">Total (IVA incluido)</dt>
            <dd className={`${store.amount} heading-6`}>{formatCLP(order.subtotal + order.shipping)}</dd>
          </div>
        </dl>

        <p className={`${store.muted} caption-2`}>
          Compra de prueba registrada en NODO. No se realizó ningún cobro real ni se generó un despacho.
        </p>
      </article>

      {order.state !== "Cancelado" && (
        <section className={`${styles.receiptCard} noPrint`} aria-labelledby="aftersales-title">
          <h2 id="aftersales-title" className="heading-6">
            Posventa: retracto (10 días) o garantía legal (6 meses)
          </h2>
          <p className={`${store.muted} body-6`}>
            Puedes ejercer tu derecho a retracto dentro de 10 días desde la recepción o solicitar garantía legal de 6
            meses eligiendo devolución, cambio o reparación.
          </p>

          {caseError && (
            <div className={styles.alert} role="alert">
              {caseError}
            </div>
          )}
          {caseSuccess && (
            <p className={`${styles.lowStockNote} body-6`} role="status">
              {caseSuccess}
            </p>
          )}

          <form className={styles.embeddedBoard} onSubmit={submitAftersales} noValidate>
            <div className={styles.twoCol}>
              <label className={styles.formField}>
                <span className="body-4">Tipo de solicitud</span>
                <select value={kind} onChange={(e) => setKind(e.target.value as AftersalesKind)}>
                  <option value="retracto">Retracto legal (10 días)</option>
                  <option value="garantia">Garantía legal (6 meses)</option>
                </select>
              </label>

              {kind === "garantia" && (
                <label className={styles.formField}>
                  <span className="body-4">Opción que eliges</span>
                  <select value={remedy} onChange={(e) => setRemedy(e.target.value as WarrantyRemedy)}>
                    <option value="devolucion">Devolución del dinero</option>
                    <option value="cambio">Cambio de producto</option>
                    <option value="reparacion">Reparación</option>
                  </select>
                </label>
              )}
            </div>

            <label className={styles.formField}>
              <span className="body-4">Motivo o detalle del caso</span>
              <input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Ej. El monitor no entrega señal HDMI o deseo ejercer retracto."
                maxLength={300}
                required
              />
            </label>

            <div className={styles.orderActions}>
              <button type="submit" className={`${store.button} button-md`} data-tone="secondary">
                Registrar solicitud de posventa
              </button>
              <Link href="/cambios-y-garantia" className={store.inlineLink}>
                Ver política completa
              </Link>
            </div>
          </form>

          {orderCases.length > 0 && (
            <ul className={`${styles.orderItems} body-6`}>
              {orderCases.map((entry) => (
                <li key={entry.id}>
                  <div>
                    <strong className="body-5">
                      {entry.id} · {aftersalesKindLabel(entry.kind)}
                    </strong>
                    <p className={`${store.muted} caption-2`}>
                      {remedyLabel(entry.remedy)} — {entry.reason}
                    </p>
                  </div>
                  <Tag state={entry.status === "Resuelta" ? "tested" : "pending"}>{entry.status}</Tag>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </section>
  );
}
