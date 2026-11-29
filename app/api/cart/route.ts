import { NextRequest, NextResponse } from "next/server";
import { type CartLine } from "@/lib/cart";
import { ensureSchema, getSql, isDatabaseConfigured } from "@/lib/db";
import { normalizeOrderLines } from "@/lib/order-service";
import { attachSessionCookie, getOrCreateSessionId } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ mode: "local", lines: [] });
  }

  const { sid, isNew } = getOrCreateSessionId(request);
  try {
    await ensureSchema();
    const sql = getSql();
    const rows = (await sql`
      SELECT product_id, qty
      FROM cart_items
      WHERE session_id = ${sid}
      ORDER BY updated_at ASC
    `) as { product_id: string; qty: number }[];

    const lines: CartLine[] = rows.map((row) => ({ productId: row.product_id, qty: Number(row.qty) }));
    return attachSessionCookie(NextResponse.json({ mode: "neon", lines }), sid, isNew);
  } catch {
    return NextResponse.json({ error: "No pudimos cargar tu carro." }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ mode: "local" });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Cuerpo JSON inválido." }, { status: 400 });
  }

  const rawLines = (body as { lines?: unknown })?.lines;
  if (!Array.isArray(rawLines)) {
    return NextResponse.json({ error: "Se esperaba una lista de líneas del carro." }, { status: 400 });
  }

  const lines = normalizeOrderLines(rawLines);
  const { sid, isNew } = getOrCreateSessionId(request);

  try {
    await ensureSchema();
    const sql = getSql();
    await sql`DELETE FROM cart_items WHERE session_id = ${sid}`;
    for (const line of lines) {
      await sql`
        INSERT INTO cart_items (session_id, product_id, qty, updated_at)
        VALUES (${sid}, ${line.productId}, ${line.qty}, now())
      `;
    }
    return attachSessionCookie(NextResponse.json({ mode: "neon", lines }), sid, isNew);
  } catch {
    return NextResponse.json({ error: "No pudimos sincronizar tu carro." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ mode: "local" });
  }

  const { sid, isNew } = getOrCreateSessionId(request);
  try {
    await ensureSchema();
    const sql = getSql();
    await sql`DELETE FROM cart_items WHERE session_id = ${sid}`;
    return attachSessionCookie(NextResponse.json({ mode: "neon", lines: [] }), sid, isNew);
  } catch {
    return NextResponse.json({ error: "No pudimos vaciar tu carro." }, { status: 500 });
  }
}
