import { NextRequest, NextResponse } from "next/server";
import { CONSULTED, PRODUCT } from "@/lib/catalog";
import { findRow, matchesQuery, rowLabel, verdictFor } from "@/lib/compat";
import { COMPAT_ROWS } from "@/lib/compat-data";

// API estructurada de compatibilidad por modelo y chip de Mac, con fuente y veredicto verificable.
export function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const macId = searchParams.get("mac")?.trim();
  const q = searchParams.get("q")?.trim() ?? "";

  if (macId) {
    const row = findRow(COMPAT_ROWS, macId);
    if (!row) {
      return NextResponse.json({ error: "Modelo de Mac no encontrado" }, { status: 404 });
    }
    return NextResponse.json(
      {
        product: PRODUCT.id,
        consulted: CONSULTED,
        mac: { ...row, verdict: verdictFor(row) },
      },
      { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600" } },
    );
  }

  const rows = (q ? COMPAT_ROWS.filter((row) => matchesQuery(rowLabel(row), q)) : COMPAT_ROWS).map((row) => ({
    ...row,
    verdict: verdictFor(row),
  }));

  return NextResponse.json(
    {
      product: PRODUCT.id,
      consulted: CONSULTED,
      count: rows.length,
      models: rows,
    },
    { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600" } },
  );
}
