"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import AdminShell from "./AdminShell";
import { formatCLP } from "@/lib/catalog";
import type { StoreCategory, StoreProductRecord } from "@/lib/catalog-service";
import {
  ORDER_CHANGE,
  orderSnapshot,
  ordersByState,
  parseOrders,
  productBreakdown,
  summarizeOrders,
  type DemoOrder,
} from "@/lib/demo-orders";
import { useAuth, type AuthUser } from "@/components/store/AuthProvider";
import styles from "@/components/store/demo.module.css";
import store from "@/components/store/store.module.css";

function subscribeOrders(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(ORDER_CHANGE, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(ORDER_CHANGE, callback);
  };
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const localOrders = parseOrders(useSyncExternalStore(subscribeOrders, orderSnapshot, () => "[]"));
  const [remoteOrders, setRemoteOrders] = useState<DemoOrder[] | null>(null);
  const [products, setProducts] = useState<StoreProductRecord[]>([]);
  const [categories, setCategories] = useState<StoreCategory[]>([]);
  const [users, setUsers] = useState<AuthUser[]>([]);

  useEffect(() => {
    if (user?.role !== "ADMIN") return;
    Promise.all([
      fetch("/api/products?all=1").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/categories").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/admin/users").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/orders").then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([prodData, catData, userData, ordData]) => {
        if (Array.isArray(prodData?.products)) setProducts(prodData.products);
        if (Array.isArray(catData?.categories)) setCategories(catData.categories);
        if (Array.isArray(userData?.users)) setUsers(userData.users);
        if (ordData?.mode === "neon" && Array.isArray(ordData.orders)) {
          setRemoteOrders(ordData.orders);
        }
      })
      .catch(() => {});
  }, [user]);

  const orders = remoteOrders ?? localOrders;
  const stats = summarizeOrders(orders);
  const stateBreakdown = ordersByState(orders);
  const topProducts = productBreakdown(orders);
  const maxState = Math.max(1, ...stateBreakdown.map((s) => s.count));
  const maxUnits = Math.max(1, ...topProducts.map((p) => p.units));
  const lowStockProducts = products.filter((p) => p.active && p.stock <= 2);

  return (
    <AdminShell
      title="Panel de Administración"
      description="Resumen operativo en vivo de ventas, catálogo, inventario, pagos Flow y usuarios."
    >
      <dl className={styles.kpiGrid} aria-label="Indicadores principales">
        <div className={styles.kpiCard}>
          <dt className="caption-2">Ingresos confirmados</dt>
          <dd className={`${styles.kpiValue} ${store.amount}`}>{formatCLP(stats.confirmedRevenue)}</dd>
        </div>
        <div className={styles.kpiCard}>
          <dt className="caption-2">Pedidos totales</dt>
          <dd className={`${styles.kpiValue} ${store.amount}`}>{stats.totalOrders}</dd>
        </div>
        <div className={styles.kpiCard}>
          <dt className="caption-2">Productos / Categorías</dt>
          <dd className={`${styles.kpiValue} ${store.amount}`}>
            {products.length} / {categories.length}
          </dd>
        </div>
        <div className={styles.kpiCard}>
          <dt className="caption-2">Usuarios registrados</dt>
          <dd className={`${styles.kpiValue} ${store.amount}`}>{users.length}</dd>
        </div>
      </dl>

      {lowStockProducts.length > 0 && (
        <p className={`${styles.lowStockNote} caption-2`} role="status">
          Alerta de stock bajo:{" "}
          {lowStockProducts.map((p) => `${p.title} (${p.stock} u)`).join(" · ")}.
        </p>
      )}

      <div className={styles.analyticsGrid}>
        <section className={styles.analyticsCard} aria-labelledby="dash-states">
          <h2 id="dash-states" className="heading-6">
            Órdenes por estado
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
                    style={{ width: `${Math.round((row.count / maxState) * 100)}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.analyticsCard} aria-labelledby="dash-products">
          <h2 id="dash-products" className="heading-6">
            Productos más pedidos
          </h2>
          {topProducts.length === 0 ? (
            <p className={`${store.muted} body-6`}>Aún no hay pedidos confirmados.</p>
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
                      style={{ width: `${Math.round((row.units / maxUnits) * 100)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className={styles.kpiGrid}>
        <Link href="/admin/productos" className={styles.accountTile}>
          <strong className="heading-6">Gestionar Productos</strong>
          <span className={`${store.muted} body-6`}>Crear, editar precios, stock, imágenes y activar/desactivar SKUs.</span>
        </Link>
        <Link href="/admin/categorias" className={styles.accountTile}>
          <strong className="heading-6">Gestionar Categorías</strong>
          <span className={`${store.muted} body-6`}>Organiza las categorías visibles en los filtros de la tienda.</span>
        </Link>
        <Link href="/admin/pedidos" className={styles.accountTile}>
          <strong className="heading-6">Pedidos y Pagos Flow</strong>
          <span className={`${store.muted} body-6`}>Avanza estados de despacho, controla inventario y exporta CSV.</span>
        </Link>
        <Link href="/admin/usuarios" className={styles.accountTile}>
          <strong className="heading-6">Gestionar Usuarios</strong>
          <span className={`${store.muted} body-6`}>Administra cuentas registradas y asigna roles Admin / Cliente.</span>
        </Link>
      </div>
    </AdminShell>
  );
}
