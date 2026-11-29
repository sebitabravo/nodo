import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/auth";
import { createProduct, listProducts } from "@/lib/catalog-service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const includeInactive = searchParams.get("all") === "1" && (await isAdminRequest(request));
  const category = searchParams.get("category")?.trim().toLocaleLowerCase("es-CL") ?? "";
  const query = searchParams.get("q")?.trim().toLocaleLowerCase("es-CL") ?? "";

  let products = await listProducts({ includeInactive });
  if (category && category !== "todas") {
    products = products.filter(
      (p) =>
        p.categoryName.toLocaleLowerCase("es-CL") === category ||
        p.categoryId.toLocaleLowerCase("es-CL") === category,
    );
  }
  if (query) {
    products = products.filter((p) =>
      `${p.title} ${p.summary} ${p.categoryName}`.toLocaleLowerCase("es-CL").includes(query),
    );
  }

  return NextResponse.json({ count: products.length, products });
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

  const raw = (body ?? {}) as Record<string, unknown>;
  const result = await createProduct({
    title: typeof raw.title === "string" ? raw.title : "",
    summary: typeof raw.summary === "string" ? raw.summary : "",
    description: typeof raw.description === "string" ? raw.description : undefined,
    price: Number(raw.price),
    categoryId: typeof raw.categoryId === "string" ? raw.categoryId : "",
    imageUrl: typeof raw.imageUrl === "string" ? raw.imageUrl : undefined,
    stock: Number(raw.stock ?? 5),
    active: raw.active !== undefined ? Boolean(raw.active) : true,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ product: result.product }, { status: 201 });
}
