import { NextRequest, NextResponse } from "next/server";
import { CONSULTED, STORE_PRODUCTS } from "@/lib/catalog";

// Catálogo estructurado en JSON (solo lectura) para integraciones y búsqueda por categoría o texto.
export function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category")?.trim();
  const q = searchParams.get("q")?.trim().toLocaleLowerCase("es-CL") ?? "";

  const products = STORE_PRODUCTS.filter((product) => {
    if (category && category !== "Todas" && product.category !== category) return false;
    if (!q) return true;
    return `${product.title} ${product.category} ${product.summary}`.toLocaleLowerCase("es-CL").includes(q);
  });

  return NextResponse.json(
    {
      currency: "CLP",
      vatIncluded: true,
      consulted: CONSULTED,
      count: products.length,
      products,
    },
    { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600" } },
  );
}
