"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import AdminShell from "./AdminShell";
import { useAuth } from "@/components/store/AuthProvider";
import { formatCLP } from "@/lib/catalog";
import {
  PLAN,
  breakEvenOrders,
  cashGuardUnits,
  orderContributionForSale,
  orderEconomics,
} from "@/lib/economics";
import {
  ORDER_CHANGE,
  orderSnapshot,
  parseOrders,
  summarizeOrders,
  type DemoOrder,
} from "@/lib/demo-orders";
import { Tag } from "@/components/store/ui";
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

export default function AdminEconomics() {
  const { user } = useAuth();
  const localOrders = parseOrders(useSyncExternalStore(subscribeOrders, orderSnapshot, () => "[]"));
  const [remoteOrders, setRemoteOrders] = useState<DemoOrder[] | null>(null);
  const [supplierCost, setSupplierCost] = useState<number>(PLAN.supplierCostCap);
  const [availableCash, setAvailableCash] = useState<number>(60000);
  const [pendingRefunds, setPendingRefunds] = useState<number>(0);

  useEffect(() => {
    if (user?.role !== "ADMIN") return;
    fetch("/api/orders")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.mode === "neon" && Array.isArray(data.orders)) {
          setRemoteOrders(data.orders);
        }
      })
      .catch(() => {});
  }, [user]);

  const orders = remoteOrders ?? localOrders;
  const confirmedOrders = orders.filter((o) => o.state !== "Cancelado");
  const stats = summarizeOrders(orders);
  const econ = orderEconomics(supplierCost);
  const tiendanubeBreakEven = breakEvenOrders(PLAN.tiendanubeMonthly, econ.contribution);
  const shopifyBreakEven = breakEvenOrders(PLAN.shopifyMonthly, econ.contribution);
  const unitsAllowed = cashGuardUnits(availableCash, supplierCost, PLAN.shippingReference, pendingRefunds);

  const ledger = confirmedOrders.map((order) => ({
    order,
    calc: orderContributionForSale(order.subtotal, order.shipping, supplierCost),
  }));
  const totalContribution = ledger.reduce((sum, row) => sum + row.calc.contribution, 0);

  const g1Pass = supplierCost <= PLAN.supplierCostCap;
  const g3Progress = `${confirmedOrders.length} / ${PLAN.pilotTargetOrders} pedidos`;
  const g4Eligible = supplierCost <= 12000;

  return (
    <AdminShell
      title="Economía, Caja y Compuertas G1–G4"
      description="Libro de contribución por pedido, guardia de caja (abono Flow al 3° día hábil) y metas del piloto de 45 días según el Informe Evaluación 3."
    >
      <div className={styles.addressLayout}>
        <section className={styles.addressForm} aria-labelledby="sim-title">
          <h2 id="sim-title" className="heading-6">
            Simulador de costo proveedor y guardia de caja
          </h2>

          <label className={styles.formField}>
            <span className="body-4">Costo neto proveedor por unidad (tope G1: $16.000)</span>
            <input
              type="number"
              inputMode="numeric"
              min={8000}
              max={26000}
              step={500}
              value={supplierCost}
              onChange={(e) => setSupplierCost(Math.max(0, Number(e.target.value) || 0))}
            />
          </label>

          <div className={styles.categoryChips} aria-label="Escenarios rápidos de costo">
            {[12000, 14000, 16000, 18000, 20000].map((cost) => (
              <button
                key={cost}
                type="button"
                className={styles.categoryChip}
                data-active={supplierCost === cost ? "" : undefined}
                onClick={() => setSupplierCost(cost)}
              >
                {formatCLP(cost)}
              </button>
            ))}
          </div>

          <div className={styles.twoCol}>
            <label className={styles.formField}>
              <span className="body-4">Capital circulante en caja</span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                step={5000}
                value={availableCash}
                onChange={(e) => setAvailableCash(Math.max(0, Number(e.target.value) || 0))}
              />
            </label>

            <label className={styles.formField}>
              <span className="body-4">Reembolsos pendientes</span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                step={5000}
                value={pendingRefunds}
                onChange={(e) => setPendingRefunds(Math.max(0, Number(e.target.value) || 0))}
              />
            </label>
          </div>

          <p className={`${store.muted} caption-2`}>
            Regla de apertura v5.1: mantener {formatCLP(PLAN.refundReserve)} apartados para devoluciones por retracto sin
            depender del próximo abono de Flow.
          </p>
        </section>

        <section className={styles.receiptCard} aria-labelledby="unit-econ-title">
          <div className={styles.orderHead}>
            <h2 id="unit-econ-title" className="heading-6">
              Contribución unitaria (UH6120C a {formatCLP(PLAN.price)})
            </h2>
            <Tag state={econ.contribution >= PLAN.minContributionAlert ? "tested" : "limit"}>
              {econ.contribution >= PLAN.minContributionAlert ? "Margen saludable" : "Alerta < $5.000"}
            </Tag>
          </div>

          <dl className={styles.receiptTotals}>
            <div>
              <dt className="body-6">Venta neta sin IVA ({formatCLP(PLAN.price)} ÷ 1,19)</dt>
              <dd className={`${store.amount} body-6`}>{formatCLP(econ.net)}</dd>
            </div>
            <div>
              <dt className="body-6">Comisión Flow (2,89% + IVA sobre {formatCLP(PLAN.price + PLAN.shippingReference)})</dt>
              <dd className={`${store.amount} body-6`}>−{formatCLP(econ.flowFee)}</dd>
            </div>
            <div>
              <dt className="body-6">Reserva operativa y posventa</dt>
              <dd className={`${store.amount} body-6`}>−{formatCLP(econ.reserve)}</dd>
            </div>
            <div>
              <dt className="body-6">Costo neto proveedor</dt>
              <dd className={`${store.amount} body-6`}>−{formatCLP(supplierCost)}</dd>
            </div>
            <div className={styles.receiptGrandTotal}>
              <dt className="body-4">Contribución antes de fijos y anuncios</dt>
              <dd className={`${store.amount} heading-6`}>{formatCLP(econ.contribution)}</dd>
            </div>
          </dl>

          <dl className={styles.kpiGrid}>
            <div className={styles.kpiCard}>
              <dt className="caption-2">Unidades financiables (Guardia de caja)</dt>
              <dd className={`${styles.kpiValue} ${store.amount}`}>{unitsAllowed}</dd>
            </div>
            <div className={styles.kpiCard}>
              <dt className="caption-2">Equilibrio Tiendanube ($9.519/mes)</dt>
              <dd className={`${styles.kpiValue} ${store.amount}`}>
                {tiendanubeBreakEven ? `${tiendanubeBreakEven} ped.` : "No cubre"}
              </dd>
            </div>
            <div className={styles.kpiCard}>
              <dt className="caption-2">Equilibrio Shopify ($25.000/mes)</dt>
              <dd className={`${styles.kpiValue} ${store.amount}`}>
                {shopifyBreakEven ? `${shopifyBreakEven} ped.` : "No cubre"}
              </dd>
            </div>
          </dl>
        </section>
      </div>

      <section className={styles.analyticsCard} aria-labelledby="gates-title">
        <h2 id="gates-title" className="heading-6">
          Semáforo de Compuertas del Piloto (G1–G4)
        </h2>
        <ul className={`${styles.inventoryList} body-6`}>
          <li>
            <span>
              <strong>G1 · Proveedor</strong> — Cotización escrita ≤ {formatCLP(PLAN.supplierCostCap)} netos + factura +
              despacho unitario
            </span>
            <Tag state={g1Pass ? "tested" : "limit"}>{g1Pass ? "Dentro de tope" : "Sobre tope"}</Tag>
          </li>
          <li>
            <span>
              <strong>G2 · Muestra física</strong> — Prueba en Mac real (HDMI, Ethernet, USB, PD) ≥ 80/100 pts + reserva{" "}
              {formatCLP(PLAN.refundReserve)}
            </span>
            <Tag state="pending">Por ejecutar en Mac físico</Tag>
          </li>
          <li>
            <span>
              <strong>G3 · Demanda orgánica (45 días)</strong> — Meta ≥ 5 pedidos pagados externos y ≥ 500 sesiones (≥ 1%)
            </span>
            <Tag state={confirmedOrders.length >= PLAN.pilotTargetOrders ? "tested" : "spec"}>{g3Progress}</Tag>
          </li>
          <li>
            <span>
              <strong>G4 · Publicidad pagada</strong> — Solo si costo ≤ $12.000 netos y CPA ≤ contribución − $5.000
            </span>
            <Tag state={g4Eligible ? "tested" : "limit"}>{g4Eligible ? "Habilitable ($15.000 tope)" : "Cerrada (solo orgánico)"}</Tag>
          </li>
        </ul>
      </section>

      <section className={styles.analyticsCard} aria-labelledby="ledger-title">
        <div className={styles.orderHead}>
          <h2 id="ledger-title" className="heading-6">
            Libro de contribución en vivo ({ledger.length} pedidos confirmados)
          </h2>
          <strong className={`${store.amount} body-4`}>
            Contribución acumulada: {formatCLP(totalContribution)} · Ventas brutas: {formatCLP(stats.confirmedRevenue)}
          </strong>
        </div>

        {ledger.length === 0 ? (
          <p className={`${store.muted} body-6`}>
            Completa un pedido de prueba con Flow para ver su fila automática de margen neto y comisión.
          </p>
        ) : (
          <ul className={`${styles.inventoryList} body-6`}>
            {ledger.map(({ order, calc }) => (
              <li key={order.id}>
                <span>
                  <strong style={{ fontFamily: "var(--font-mono)" }}>{order.id}</strong> · Bruto{" "}
                  {formatCLP(order.subtotal + order.shipping)} · Flow −{formatCLP(calc.flowFee)} · Reserva −
                  {formatCLP(calc.reserve)}
                </span>
                <Tag state={calc.contribution >= PLAN.minContributionAlert ? "tested" : "limit"}>
                  Contribución {formatCLP(calc.contribution)}
                </Tag>
              </li>
            ))}
          </ul>
        )}
      </section>
    </AdminShell>
  );
}
