import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql, isDatabaseConfigured } from "@/lib/db";
import { isValidProductId } from "@/lib/favorites";
import { attachSessionCookie, getOrCreateSessionId } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ mode: "local", ids: [] });
  }

  const { sid, isNew } = getOrCreateSessionId(request);
  try {
    await ensureSchema();
    const sql = getSql();
    const rows = (await sql`
      SELECT product_id
      FROM favorites
      WHERE session_id = ${sid}
      ORDER BY created_at DESC
    `) as { product_id: string }[];
    const ids = rows.map((row) => row.product_id);
    return attachSessionCookie(NextResponse.json({ mode: "neon", ids }), sid, isNew);
  } catch {
    return NextResponse.json({ error: "No pudimos cargar tus productos guardados." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ mode: "local" });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Cuerpo JSON inválido." }, { status: 400 });
  }

  const productId = (body as { productId?: unknown })?.productId;
  if (typeof productId !== "string" || !isValidProductId(productId)) {
    return NextResponse.json({ error: "Producto inválido." }, { status: 400 });
  }

  const { sid, isNew } = getOrCreateSessionId(request);
  try {
    await ensureSchema();
    const sql = getSql();
    const existing = (await sql`
      SELECT 1 FROM favorites WHERE session_id = ${sid} AND product_id = ${productId} LIMIT 1
    `) as unknown[];

    if (existing.length > 0) {
      await sql`DELETE FROM favorites WHERE session_id = ${sid} AND product_id = ${productId}`;
    } else {
      await sql`INSERT INTO favorites (session_id, product_id) VALUES (${sid}, ${productId}) ON CONFLICT DO NOTHING`;
    }

    const rows = (await sql`
      SELECT product_id FROM favorites WHERE session_id = ${sid} ORDER BY created_at DESC
    `) as { product_id: string }[];

    return attachSessionCookie(
      NextResponse.json({ mode: "neon", ids: rows.map((row) => row.product_id), saved: existing.length === 0 }),
      sid,
      isNew,
    );
  } catch {
    return NextResponse.json({ error: "No pudimos actualizar tus guardados." }, { status: 500 });
  }
}
