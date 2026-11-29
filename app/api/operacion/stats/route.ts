import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/db";
import { demoInventory, lowStockItems, ordersByState, productBreakdown, summarizeOrders } from "@/lib/demo-orders";
import { getStockOverridesFromDb, listOrdersFromDb } from "@/lib/order-service";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({
      mode: "local",
      stats: null,
      byState: [],
      topProducts: [],
      lowStock: [],
      inventory: null,
    });
  }

  try {
    const [orders, overrides] = await Promise.all([listOrdersFromDb(), getStockOverridesFromDb()]);
    const inventory = demoInventory(orders, overrides);
    return NextResponse.json({
      mode: "neon",
      stats: summarizeOrders(orders),
      byState: ordersByState(orders),
      topProducts: productBreakdown(orders),
      lowStock: lowStockItems(inventory),
      inventory,
    });
  } catch {
    return NextResponse.json({ error: "No pudimos calcular el resumen de operación." }, { status: 500 });
  }
}
