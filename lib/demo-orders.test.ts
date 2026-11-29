import { describe, expect, it } from "vitest";
import { PRODUCT, STORE_PRODUCTS } from "./catalog";
import {
  demoInventory,
  lowStockItems,
  ordersByState,
  ordersToCsv,
  parseOrders,
  productBreakdown,
  summarizeOrders,
  type DemoOrder,
} from "./demo-orders";

const order: DemoOrder = {
  id: "NODO-TEST",
  createdAt: 1764374400000,
  items: [{ title: PRODUCT.title, qty: 2, price: PRODUCT.price }],
  subtotal: 69980,
  shipping: 4000,
  state: "Confirmado",
  paymentMethod: "card",
  destination: "Temuco, La Araucanía",
};

describe("demo orders", () => {
  it("recovers valid saved orders and ignores malformed entries", () => {
    expect(parseOrders(JSON.stringify([null, { id: "invalid" }, order]))).toEqual([order]);
    expect(parseOrders("invalid JSON")).toEqual([]);
  });

  it("reserves units through delivery, respects stock overrides, and releases on cancellation", () => {
    expect(demoInventory([order])[PRODUCT.id]).toBe(6);
    expect(demoInventory([order], { [PRODUCT.id]: 12 })[PRODUCT.id]).toBe(10);
    expect(demoInventory([{ ...order, state: "Entregado" }])[PRODUCT.id]).toBe(6);
    expect(demoInventory([{ ...order, state: "Cancelado" }])[PRODUCT.id]).toBe(8);
  });

  it("summarizes real order metrics excluding canceled revenue", () => {
    const stats = summarizeOrders([
      order,
      { ...order, id: "NODO-2", state: "Entregado" },
      { ...order, id: "NODO-3", state: "Cancelado" },
    ]);
    expect(stats.totalOrders).toBe(3);
    expect(stats.activeOrders).toBe(1);
    expect(stats.deliveredOrders).toBe(1);
    expect(stats.canceledOrders).toBe(1);
    expect(stats.confirmedRevenue).toBe((69980 + 4000) * 2);
  });

  it("exports valid CSV with escaped cells", () => {
    const csv = ordersToCsv([order]);
    expect(csv).toContain("ID,Fecha,Estado,Medio de pago,Destino,Productos,Subtotal,Despacho,Total");
    expect(csv).toContain("NODO-TEST");
    expect(csv).toContain('"Temuco, La Araucanía"');
    expect(csv).toContain("73980");
  });

  it("detects low-stock products sorted from lowest availability", () => {
    const alerts = lowStockItems({
      "tp-link-uh6120c": 2,
      "soporte-aluminio": 0,
      "cable-hdmi": 5,
    });
    expect(alerts.map((a) => [a.productId, a.available])).toEqual([
      ["soporte-aluminio", 0],
      ["tp-link-uh6120c", 2],
    ]);
  });

  it("aggregates real product units and status counts excluding canceled revenue", () => {
    const cable = STORE_PRODUCTS.find((p) => p.id === "cable-hdmi")!;
    const orders: DemoOrder[] = [
      order,
      {
        ...order,
        id: "NODO-2",
        state: "Entregado",
        items: [{ title: cable.title, qty: 3, price: cable.price }],
        subtotal: cable.price * 3,
      },
      {
        ...order,
        id: "NODO-3",
        state: "Cancelado",
      },
    ];

    const byProduct = productBreakdown(orders);
    expect(byProduct[0]).toMatchObject({ productId: "cable-hdmi", units: 3 });
    expect(byProduct[1]).toMatchObject({ productId: PRODUCT.id, units: 2 });

    const byState = Object.fromEntries(ordersByState(orders).map((row) => [row.state, row.count]));
    expect(byState).toEqual({
      Confirmado: 1,
      Preparando: 0,
      Despachado: 0,
      Entregado: 1,
      Cancelado: 1,
    });
  });
});
