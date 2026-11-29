import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/auth";
import { isDatabaseConfigured } from "@/lib/db";
import { demoInventory, lowStockItems, ordersByState, productBreakdown, summarizeOrders } from "@/lib/demo-orders";
import { getStockOverridesFromDb, listOrdersFromDb } from "@/lib/order-service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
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

  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ error: "Requiere permisos de administrador." }, { status: 403 });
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
