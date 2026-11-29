"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { PRODUCT, STORE_PRODUCTS, formatCLP } from "@/lib/catalog";
import { unitsLabel } from "@/lib/cart";
import {
  DEFAULT_DEMO_STOCK,
  ORDER_CHANGE,
  ORDER_STATES,
  demoInventory,
  demoOrderDate,
  lowStockItems,
  orderSnapshot,
  ordersByState,
  ordersToCsv,
  parseOrders,
  parseStockOverrides,
  paymentMethodLabel,
  paymentStatusLabel,
  productBreakdown,
  saveOrders,
  saveStockOverrides,
  stockOverrideSnapshot,
  summarizeOrders,
  supplierStatusLabel,
  type DemoOrder,
  type SupplierDispatchStatus,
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

function supplierStatusToTag(status?: SupplierDispatchStatus): TagState {
  if (status === "sent") return "tested";
  if (status === "failed") return "limit";
  if (status === "manual") return "spec";
  return "pending";
}

function buildQuickPurchaseOrderText(order: DemoOrder): string {
  return [
    `ORDEN DE DESPACHO DROPSHIPPING · ${order.id}`,
    `Fecha: ${demoOrderDate.format(order.createdAt)}`,
    ...(order.flowOrder ? [`Pago Flow #: ${order.flowOrder}`] : []),
    "",
    "PRODUCTOS:",
    ...order.items.map((item) => `- ${item.qty} × ${item.title}`),
    "",
    `DESTINO: ${order.destination ?? "Confirmar dirección en panel NODO"}`,
    ...(order.notes ? [`NOTAS: ${order.notes}`] : []),
    "",
    "Despachar directo al cliente final sin precios en el paquete (NODO).",
  ].join("\n");
}

const FILTER_STATES = ["Todos", ...ORDER_STATES, "Cancelado"] as const;

export default function OrderBoard({ manage, embedded = false }: { manage: boolean; embedded?: boolean }) {
  const localOrders = parseOrders(useSyncExternalStore(subscribe, orderSnapshot, () => "[]"));
  const localOverrides = parseStockOverrides(useSyncExternalStore(subscribe, stockOverrideSnapshot, () => "{}"));
  const [backendMode, setBackendMode] = useState<"local" | "neon">("local");
  const [remoteOrders, setRemoteOrders] = useState<DemoOrder[]>([]);
  const [remoteOverrides, setRemoteOverrides] = useState<Record<string, number>>({});
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<(typeof FILTER_STATES)[number]>("Todos");
  const [error, setError] = useState<string | null>(null);
  const [dispatchNotice, setDispatchNotice] = useState<string | null>(null);
  const [dispatchingId, setDispatchingId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/orders")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.mode === "neon" && Array.isArray(data.orders)) {
          setBackendMode("neon");
          setRemoteOrders(data.orders);
          setRemoteOverrides(data.overrides ?? {});
        }
      })
      .catch(() => {});
  }, []);

  const orders = backendMode === "neon" ? remoteOrders : localOrders;
  const overrides = backendMode === "neon" ? remoteOverrides : localOverrides;
  const inventory = manage ? demoInventory(orders, overrides) : null;
  const stats = manage ? summarizeOrders(orders) : null;
  const lowStock = inventory ? lowStockItems(inventory) : [];
  const stateBreakdown = manage ? ordersByState(orders) : [];
  const topProducts = manage ? productBreakdown(orders) : [];
  const maxStateCount = Math.max(1, ...stateBreakdown.map((entry) => entry.count));
  const maxProductUnits = Math.max(1, ...topProducts.map((entry) => entry.units));

  const term = query.trim().toLocaleLowerCase("es-CL");
  const filtered = orders.filter((order) => {
    if (statusFilter !== "Todos" && order.state !== statusFilter) return false;
    if (!term) return true;
    const hay = `${order.id} ${order.destination ?? ""} ${order.items.map((i) => i.title).join(" ")}`.toLocaleLowerCase(
      "es-CL",
    );
    return hay.includes(term);
  });

  function exportCsv() {
    const csv = ordersToCsv(filtered);
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "nodo-pedidos.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  async function adjustBaseStock(productId: string, delta: number) {
    if (!inventory) return;
    const currentAvailable = inventory[productId] ?? 0;
    const base = overrides[productId] ?? DEFAULT_DEMO_STOCK[productId] ?? 0;
    const reserved = Math.max(0, base - currentAvailable);
    const nextAvailable = Math.max(0, Math.min(999, currentAvailable + delta));
    const nextBase = nextAvailable + reserved;

    if (backendMode === "neon") {
      try {
        const res = await fetch("/api/inventory", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId, baseStock: nextBase }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          setError(data?.error ?? "No pudimos actualizar el stock en Neon.");
          return;
        }
        setRemoteOverrides(data.overrides ?? {});
        setError(null);
      } catch {
        setError("Error de red al actualizar el inventario.");
      }
      return;
    }

    try {
      saveStockOverrides({ ...overrides, [productId]: nextBase });
      setError(null);
    } catch {
      setError("El navegador bloqueó el almacenamiento local. Habilítalo y vuelve a intentar.");
    }
  }

  async function resetStock() {
    if (backendMode === "neon") {
      try {
        const res = await fetch("/api/inventory", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reset: true }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          setError(data?.error ?? "No pudimos restablecer el stock en Neon.");
          return;
        }
        setRemoteOverrides(data.overrides ?? {});
        setError(null);
      } catch {
        setError("Error de red al restablecer el stock.");
      }
      return;
    }

    try {
      saveStockOverrides({});
      setError(null);
    } catch {
      setError("El navegador bloqueó el almacenamiento local. Habilítalo y vuelve a intentar.");
    }
  }

  const totalUnitsLeft = inventory ? Object.values(inventory).reduce((sum, n) => sum + n, 0) : 0;

  return (
    <section className={embedded ? styles.embeddedBoard : styles.page} aria-labelledby={embedded ? undefined : "orders-title"}>
      {!embedded && (
        <>
          <nav aria-label="Ruta" className={`${store.crumbs} caption-2`}>
            <Link href="/">Inicio</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{manage ? "Operación" : "Mis pedidos"}</span>
          </nav>

          <header className={styles.pageHeader}>
            <h1 id="orders-title" className="heading-2">
              {manage ? "Gestión de pedidos" : "Mis pedidos"}
            </h1>
            <p className={`${styles.lead} body-3`}>
              {manage
                ? backendMode === "neon"
                  ? "Avanza el estado de los pedidos, controla el stock y exporta el historial sincronizado con Neon."
                  : "Avanza el estado de los pedidos, controla el stock disponible y exporta el historial."
                : "Consulta el progreso y comprobante de tus pedidos registrados."}
            </p>
          </header>
        </>
      )}

      <div className={styles.orderActions}>
        {manage ? (
          <>
            <Link href="/pedidos" className={store.inlineLink}>
              Ver como cliente
            </Link>
            {orders.length > 0 && (
              <button type="button" className={store.textAction} onClick={exportCsv}>
                Exportar CSV ({filtered.length})
              </button>
            )}
          </>
        ) : (
          <>
            <Link href="/direcciones" className={store.inlineLink}>
              Mis direcciones
            </Link>
            <Link href="/guardados" className={store.inlineLink}>
              Guardados
            </Link>
          </>
        )}
        <Link href="/productos" className={store.inlineLink}>
          Ir al catálogo
        </Link>
      </div>

      {stats && (
        <dl className={styles.kpiGrid} aria-label="Resumen de operación">
          <div className={styles.kpiCard}>
            <dt className="caption-2">Monto confirmado</dt>
            <dd className={`${styles.kpiValue} ${store.amount}`}>{formatCLP(stats.confirmedRevenue)}</dd>
          </div>
          <div className={styles.kpiCard}>
            <dt className="caption-2">Pedidos activos</dt>
            <dd className={`${styles.kpiValue} ${store.amount}`}>{stats.activeOrders}</dd>
          </div>
          <div className={styles.kpiCard}>
            <dt className="caption-2">Entregados</dt>
            <dd className={`${styles.kpiValue} ${store.amount}`}>{stats.deliveredOrders}</dd>
          </div>
          <div className={styles.kpiCard}>
            <dt className="caption-2">Stock disponible</dt>
            <dd className={`${styles.kpiValue} ${store.amount}`}>{totalUnitsLeft}</dd>
          </div>
        </dl>
      )}

      {inventory && (
        <section className={styles.inventoryBox} aria-labelledby="inventory-title">
          <div className={styles.orderHead}>
            <h2 id="inventory-title" className="heading-6">
              Inventario disponible
            </h2>
            {Object.keys(overrides).length > 0 && (
              <button type="button" className={store.textAction} onClick={resetStock}>
                Restablecer stock inicial
              </button>
            )}
          </div>
          <ul className={`${styles.inventoryList} body-6`}>
            {STORE_PRODUCTS.map((product) => {
              const qty = inventory[product.id] ?? 0;
              return (
                <li key={product.id}>
                  <span>{product.title}</span>
                  <div className={styles.stockControls}>
                    <Tag state={qty === 0 ? "limit" : qty <= 2 ? "pending" : "spec"}>{unitsLabel(qty)}</Tag>
                    <button
                      type="button"
                      className={styles.stockBtn}
                      aria-label={`Restar 1 unidad a ${product.title}`}
                      onClick={() => adjustBaseStock(product.id, -1)}
                      disabled={qty === 0}
                    >
                      −
                    </button>
                    <button
                      type="button"
                      className={styles.stockBtn}
                      aria-label={`Sumar 1 unidad a ${product.title}`}
                      onClick={() => adjustBaseStock(product.id, 1)}
                    >
                      +
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
          {lowStock.length > 0 && (
            <p className={`${styles.lowStockNote} caption-2`} role="status">
              Stock bajo ({lowStock.map((item) => `${item.title}: ${unitsLabel(item.available)}`).join(" · ")}).
            </p>
          )}
        </section>
      )}

      {manage && orders.length > 0 && (
        <div className={styles.analyticsGrid} aria-label="Desglose de pedidos">
          <section className={styles.analyticsCard} aria-labelledby="by-state-title">
            <h2 id="by-state-title" className="heading-6">
              Pedidos por estado
            </h2>
            <ul className={`${styles.barList} body-6`}>
              {stateBreakdown.map((row) => (
                <li key={row.state}>
                  <div className={styles.barLabelRow}>
                    <span>{row.state}</span>
                    <span className={store.amount}>{row.count}</span>
                  </div>
                  <div className={styles.barTrack} aria-hidden="true">
                    <div
                      className={styles.barFill}
                      data-state={row.state === "Cancelado" ? "muted" : "accent"}
                      style={{ width: `${Math.round((row.count / maxStateCount) * 100)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className={styles.analyticsCard} aria-labelledby="top-products-title">
            <h2 id="top-products-title" className="heading-6">
              Unidades por producto
            </h2>
            {topProducts.length === 0 ? (
              <p className={`${store.muted} body-6`}>Sin pedidos confirmados todavía.</p>
            ) : (
              <ul className={`${styles.barList} body-6`}>
                {topProducts.map((row) => (
                  <li key={row.title}>
                    <div className={styles.barLabelRow}>
                      <span>{row.title}</span>
                      <span className={store.amount}>
                        {row.units} u · {formatCLP(row.revenue)}
                      </span>
                    </div>
                    <div className={styles.barTrack} aria-hidden="true">
                      <div
                        className={styles.barFill}
                        data-state="ink"
                        style={{ width: `${Math.round((row.units / maxProductUnits) * 100)}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {error && (
        <div className={styles.alert} role="alert">
          {error}
        </div>
      )}

      {orders.length > 0 && (
        <div className={styles.orderFilters}>
          <label className="body-4">
            Buscar pedido
            <input
              type="search"
              enterKeyHint="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ID, producto o comuna"
            />
          </label>
          <label className="body-4">
            Estado
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as (typeof FILTER_STATES)[number])}
            >
              {FILTER_STATES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {orders.length === 0 ? (
        <div className={styles.emptyBox}>
          <p className="body-3">Todavía no tienes pedidos registrados.</p>
          <p className="body-6">
            Revisa si el hub funciona con tu Mac, agrégalo al carro y completa tu compra para seguirla desde aquí.
          </p>
          <div className={styles.orderActions}>
            <Link href={PRODUCT.path} className={`${store.button} button-md`}>
              Ver el {PRODUCT.brand} {PRODUCT.model}
            </Link>
            <Link href="/compatibilidad" className={store.inlineLink}>
              ¿Funciona con mi Mac?
            </Link>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className={styles.emptyBox}>
          <p className="body-3">Ningún pedido coincide con ese filtro.</p>
          <button
            type="button"
            className={store.textAction}
            onClick={() => {
              setQuery("");
              setStatusFilter("Todos");
            }}
          >
            Mostrar todos los pedidos
          </button>
        </div>
      ) : (
        <ul className={styles.orderGrid}>
          {filtered.map((order) => {
            const stepIndex = order.state === "Cancelado" ? -1 : ORDER_STATES.indexOf(order.state);
            const next = stepIndex >= 0 ? ORDER_STATES[stepIndex + 1] : undefined;
            const canCancel = order.state === "Confirmado" || order.state === "Preparando";
            return (
              <li className={styles.order} key={order.id} id={order.id}>
                <div className={styles.orderHead}>
                  <h2>{order.id}</h2>
                  <span role="status">
                    <Tag state={stateToTag(order.state)}>{order.state}</Tag>
                  </span>
                </div>
                <p className={`${styles.orderDate} caption-2`}>
                  {demoOrderDate.format(order.createdAt)} · {paymentMethodLabel(order.paymentMethod)} ·{" "}
                  {paymentStatusLabel(order.paymentStatus)}
                  {order.flowOrder ? ` (${order.flowOrder})` : ""}
                  {order.destination ? ` · ${order.destination}` : ""}
                </p>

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

                <ul className={`${styles.orderItems} body-6`}>
                  {order.items.map((item) => (
                    <li key={item.title}>
                      <span>
                        {item.qty} × {item.title}
                      </span>
                      <span className={store.amount}>{formatCLP(item.price * item.qty)}</span>
                    </li>
                  ))}
                </ul>

                {order.notes && (
                  <p className={`${store.muted} caption-2`}>Instrucciones: {order.notes}</p>
                )}

                {manage && order.state !== "Cancelado" && (
                  <p className={`${styles.orderDate} caption-2`}>
                    <Tag state={supplierStatusToTag(order.supplierStatus)}>
                      {supplierStatusLabel(order.supplierStatus)}
                    </Tag>
                    {order.supplierChannel ? ` · Canal: ${order.supplierChannel}` : ""}
                    {order.supplierRef ? ` · ${order.supplierRef}` : ""}
                  </p>
                )}

                <p className={`${styles.orderTotals} body-5`}>
                  <span className={store.muted}>Despacho estimado {formatCLP(order.shipping)}</span>
                  <strong className={store.amount}>Total {formatCLP(order.subtotal + order.shipping)}</strong>
                </p>

                <div className={styles.orderActions}>
                  <Link href={`/pedidos/${encodeURIComponent(order.id)}`} className={store.inlineLink}>
                    Ver comprobante
                  </Link>
                  {manage && order.state !== "Cancelado" && backendMode === "neon" && (
                    <button
                      type="button"
                      className={store.textAction}
                      disabled={dispatchingId === order.id}
                      onClick={() => dispatchToSupplier(order.id)}
                    >
                      {dispatchingId === order.id
                        ? "Enviando OC..."
                        : order.supplierStatus === "sent"
                          ? "Reenviar OC al proveedor"
                          : "Enviar OC al proveedor"}
                    </button>
                  )}
                  {manage && order.state !== "Cancelado" && (
                    <button
                      type="button"
                      className={store.textAction}
                      onClick={() => copyPurchaseOrder(order)}
                    >
                      Copiar OC
                    </button>
                  )}
                  {manage && next && (
                    <button
                      type="button"
                      className={`${store.button} button-md`}
                      onClick={() => update(order.id, next)}
                    >
                      Marcar como {next.toLowerCase()}
                    </button>
                  )}
                  {manage && canCancel && (
                    <button
                      type="button"
                      className={store.textAction}
                      onClick={() => update(order.id, "Cancelado")}
                    >
                      Cancelar pedido
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {dispatchNotice && (
        <p role="status" className="body-6">
          {dispatchNotice}
        </p>
      )}
    </section>
  );

  async function dispatchToSupplier(orderId: string) {
    setDispatchingId(orderId);
    setError(null);
    setDispatchNotice(null);
    try {
      const res = await fetch("/api/admin/supplier", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, action: "dispatch" }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "No pudimos enviar la orden al proveedor.");
        return;
      }
      if (data?.order) {
        setRemoteOrders((prev) => prev.map((o) => (o.id === orderId ? data.order : o)));
      }
      if (data?.status === "sent") {
        setDispatchNotice(`OC de ${orderId} enviada al proveedor (${data.channel}).`);
      } else if (data?.status === "manual") {
        setDispatchNotice(`Sin correo/webhook automático configurado para ${orderId}; usa "Copiar OC" o configura tu proveedor arriba.`);
      } else {
        setError(data?.error ?? "Falló el envío al proveedor.");
      }
    } catch {
      setError("Error de red al despachar al proveedor.");
    } finally {
      setDispatchingId(null);
    }
  }

  async function copyPurchaseOrder(order: DemoOrder) {
    try {
      await navigator.clipboard.writeText(buildQuickPurchaseOrderText(order));
      setDispatchNotice(`Orden de compra ${order.id} copiada al portapapeles.`);
    } catch {
      setError("No se pudo copiar al portapapeles.");
    }
  }

  async function update(id: string, state: DemoOrder["state"]) {
    if (backendMode === "neon") {
      try {
        const res = await fetch(`/api/orders/${encodeURIComponent(id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ state }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          setError(data?.error ?? "No pudimos actualizar el estado del pedido.");
          return;
        }
        setRemoteOrders((prev) => prev.map((order) => (order.id === id ? { ...order, state } : order)));
        setError(null);
      } catch {
        setError("Error de red al actualizar el pedido.");
      }
      return;
    }

    try {
      saveOrders(parseOrders(orderSnapshot()).map((order) => (order.id === id ? { ...order, state } : order)));
      setError(null);
    } catch {
      setError("El navegador bloqueó el almacenamiento local. Habilítalo y vuelve a intentar.");
    }
  }
}
