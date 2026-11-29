import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/auth";
import { deleteProduct, getProductBySlugOrId, updateProduct } from "@/lib/catalog-service";

export const dynamic = "force-dynamic";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await getProductBySlugOrId(id);
  if (!product) {
    return NextResponse.json({ error: "Producto no encontrado." }, { status: 404 });
  }
  return NextResponse.json({ product });
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ error: "Requiere permisos de administrador." }, { status: 403 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Cuerpo JSON inválido." }, { status: 400 });
  }

  const { id } = await params;
  const raw = (body ?? {}) as Record<string, unknown>;
  const result = await updateProduct(id, {
    title: typeof raw.title === "string" ? raw.title : undefined,
    summary: typeof raw.summary === "string" ? raw.summary : undefined,
    description: typeof raw.description === "string" ? raw.description : undefined,
    price: raw.price !== undefined ? Number(raw.price) : undefined,
    categoryId: typeof raw.categoryId === "string" ? raw.categoryId : undefined,
    imageUrl: typeof raw.imageUrl === "string" ? raw.imageUrl : undefined,
    stock: raw.stock !== undefined ? Number(raw.stock) : undefined,
    active: raw.active !== undefined ? Boolean(raw.active) : undefined,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ product: result.product });
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ error: "Requiere permisos de administrador." }, { status: 403 });
  }
  const { id } = await params;
  const result = await deleteProduct(id);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ deleted: id });
}
