import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/auth";
import { isDatabaseConfigured } from "@/lib/db";
import { getLocalFlowOrderStore, getOrderFromDb } from "@/lib/order-service";
import {
  dispatchOrderToSupplier,
  getSupplierConfig,
  recordSupplierDispatch,
  saveSupplierConfig,
} from "@/lib/supplier-dispatch";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ error: "Requiere permisos de administrador." }, { status: 403 });
  }
  const config = await getSupplierConfig();
  return NextResponse.json({ config });
}

export async function PATCH(request: NextRequest) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ error: "Requiere permisos de administrador." }, { status: 403 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Cuerpo JSON inválido." }, { status: 400 });
  }
  const data = (body ?? {}) as Record<string, unknown>;
  const result = await saveSupplierConfig({
    supplierName: typeof data.supplierName === "string" ? data.supplierName : "",
    supplierEmail: typeof data.supplierEmail === "string" ? data.supplierEmail : "",
    supplierWebhookUrl: typeof data.supplierWebhookUrl === "string" ? data.supplierWebhookUrl : "",
    autoDispatch: data.autoDispatch !== false,
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ config: result.config });
}

export async function POST(request: NextRequest) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ error: "Requiere permisos de administrador." }, { status: 403 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Cuerpo JSON inválido." }, { status: 400 });
  }
  const { orderId, action, manualRef } = (body ?? {}) as Record<string, unknown>;
  if (typeof orderId !== "string" || !orderId.trim()) {
    return NextResponse.json({ error: "Falta orderId del pedido." }, { status: 400 });
  }

  const order = isDatabaseConfigured()
    ? await getOrderFromDb(orderId.trim())
    : (getLocalFlowOrderStore().get(orderId.trim()) ?? null);

  if (!order) {
    return NextResponse.json({ error: "Pedido no encontrado." }, { status: 404 });
  }
  if (order.state === "Cancelado") {
    return NextResponse.json({ error: "No se puede despachar un pedido cancelado." }, { status: 400 });
  }

  if (action === "mark_manual") {
    const ref = typeof manualRef === "string" && manualRef.trim() ? manualRef.trim().slice(0, 80) : "Enviado manualmente";
    await recordSupplierDispatch(order.id, "manual", "manual", ref, true);
    const updated = isDatabaseConfigured()
      ? await getOrderFromDb(order.id)
      : (getLocalFlowOrderStore().get(order.id) ?? order);
    return NextResponse.json({ ok: true, status: "manual", order: updated });
  }

  const dispatch = await dispatchOrderToSupplier(order, { force: true });
  const updated = isDatabaseConfigured()
    ? await getOrderFromDb(order.id)
    : (getLocalFlowOrderStore().get(order.id) ?? order);

  return NextResponse.json({
    ok: dispatch.status === "sent" || dispatch.status === "manual",
    status: dispatch.status,
    channel: dispatch.channel,
    ref: dispatch.ref,
    error: dispatch.error,
    purchaseOrderText: dispatch.purchaseOrder.text,
    order: updated,
  });
}
