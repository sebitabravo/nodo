import { randomBytes } from "node:crypto";
import { ACCESSORIES, PHOTOS, PRODUCT } from "./catalog";
import { DEFAULT_DEMO_STOCK } from "./demo-orders";
import { ensureSchema, getSql, isDatabaseConfigured } from "./db";

export interface StoreCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  productCount?: number;
}

export interface StoreProductRecord {
  id: string;
  slug: string;
  path: string;
  title: string;
  summary: string;
  description: string;
  price: number;
  categoryId: string;
  categoryName: string;
  imageUrl: string;
  stock: number;
  active: boolean;
  isCore: boolean;
}

export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

const globalCatalog = globalThis as typeof globalThis & {
  __nodoCategories?: StoreCategory[];
  __nodoProducts?: Omit<StoreProductRecord, "categoryName" | "path">[];
};

function getLocalCategories(): StoreCategory[] {
  if (!globalCatalog.__nodoCategories) {
    globalCatalog.__nodoCategories = [
      {
        id: "cat-conectividad",
        name: "Conectividad",
        slug: "conectividad",
        description: "Hubs USB-C y adaptadores verificados para Mac.",
      },
      {
        id: "cat-escritorio",
        name: "Escritorio",
        slug: "escritorio",
        description: "Soportes y organización ergonómica para MacBook.",
      },
      {
        id: "cat-cables",
        name: "Cables",
        slug: "cables",
        description: "Cables de video y datos para completar tu estación.",
      },
    ];
  }
  return globalCatalog.__nodoCategories;
}

function getLocalProducts(): Omit<StoreProductRecord, "categoryName" | "path">[] {
  if (!globalCatalog.__nodoProducts) {
    globalCatalog.__nodoProducts = [
      {
        id: PRODUCT.id,
        slug: PRODUCT.id,
        title: PRODUCT.title,
        summary: PRODUCT.summary,
        description: PRODUCT.build,
        price: PRODUCT.price,
        categoryId: "cat-conectividad",
        imageUrl: PHOTOS.hero.src,
        stock: DEFAULT_DEMO_STOCK[PRODUCT.id] ?? 8,
        active: true,
        isCore: true,
      },
      ...ACCESSORIES.map((acc) => ({
        id: acc.id,
        slug: acc.id,
        title: acc.title,
        summary: acc.summary,
        description: acc.summary,
        price: acc.price,
        categoryId: acc.category === "Cables" ? "cat-cables" : "cat-escritorio",
        imageUrl: acc.images[0].src,
        stock: DEFAULT_DEMO_STOCK[acc.id] ?? 6,
        active: true,
        isCore: true,
      })),
    ];
  }
  return globalCatalog.__nodoProducts;
}

export async function listCategories(): Promise<StoreCategory[]> {
  if (isDatabaseConfigured()) {
    await ensureSchema();
    const sql = getSql();
    const rows = (await sql`
      SELECT c.id, c.name, c.slug, c.description, COUNT(p.id)::int AS product_count
      FROM categories c
      LEFT JOIN products p ON p.category_id = c.id
      GROUP BY c.id
      ORDER BY c.created_at ASC
    `) as { id: string; name: string; slug: string; description: string; product_count: number }[];
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      slug: r.slug,
      description: r.description,
      productCount: Number(r.product_count),
    }));
  }

  const prods = getLocalProducts();
  return getLocalCategories().map((cat) => ({
    ...cat,
    productCount: prods.filter((p) => p.categoryId === cat.id).length,
  }));
}

export async function createCategory(input: {
  name: string;
  description?: string;
}): Promise<{ ok: true; category: StoreCategory } | { ok: false; status: number; error: string }> {
  const name = input.name.trim();
  const description = (input.description ?? "").trim().slice(0, 180);
  if (name.length < 2 || name.length > 50) {
    return { ok: false, status: 400, error: "El nombre de la categoría debe tener entre 2 y 50 caracteres." };
  }
  const slug = slugify(name);
  if (!slug) return { ok: false, status: 400, error: "Nombre de categoría inválido." };
  const id = `cat-${slug}`;

  if (isDatabaseConfigured()) {
    await ensureSchema();
    const sql = getSql();
    const exists = (await sql`SELECT id FROM categories WHERE slug = ${slug} OR id = ${id} LIMIT 1`) as { id: string }[];
    if (exists.length > 0) {
      return { ok: false, status: 409, error: "Ya existe una categoría con ese nombre." };
    }
    await sql`INSERT INTO categories (id, name, slug, description) VALUES (${id}, ${name}, ${slug}, ${description})`;
    return { ok: true, category: { id, name, slug, description, productCount: 0 } };
  }

  const cats = getLocalCategories();
  if (cats.some((c) => c.slug === slug || c.id === id)) {
    return { ok: false, status: 409, error: "Ya existe una categoría con ese nombre." };
  }
  const created: StoreCategory = { id, name, slug, description, productCount: 0 };
  cats.push(created);
  return { ok: true, category: created };
}

export async function deleteCategory(id: string): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  if (isDatabaseConfigured()) {
    await ensureSchema();
    const sql = getSql();
    const used = (await sql`SELECT COUNT(*)::int AS total FROM products WHERE category_id = ${id}`) as { total: number }[];
    if ((used[0]?.total ?? 0) > 0) {
      return { ok: false, status: 409, error: "No puedes eliminar una categoría que tiene productos asociados." };
    }
    const deleted = (await sql`DELETE FROM categories WHERE id = ${id} RETURNING id`) as { id: string }[];
    if (deleted.length === 0) return { ok: false, status: 404, error: "Categoría no encontrada." };
    return { ok: true };
  }

  const prods = getLocalProducts();
  if (prods.some((p) => p.categoryId === id)) {
    return { ok: false, status: 409, error: "No puedes eliminar una categoría que tiene productos asociados." };
  }
  const cats = getLocalCategories();
  const idx = cats.findIndex((c) => c.id === id);
  if (idx < 0) return { ok: false, status: 404, error: "Categoría no encontrada." };
  cats.splice(idx, 1);
  return { ok: true };
}

export async function listProducts(options?: { includeInactive?: boolean }): Promise<StoreProductRecord[]> {
  const includeInactive = options?.includeInactive ?? false;

  if (isDatabaseConfigured()) {
    await ensureSchema();
    const sql = getSql();
    const rows = (await sql`
      SELECT p.id, p.slug, p.title, p.summary, p.description, p.price, p.category_id, c.name AS category_name,
             p.image_url, p.stock, p.active, p.is_core
      FROM products p
      JOIN categories c ON c.id = p.category_id
      ORDER BY p.is_core DESC, p.created_at ASC
    `) as {
      id: string;
      slug: string;
      title: string;
      summary: string;
      description: string;
      price: number;
      category_id: string;
      category_name: string;
      image_url: string;
      stock: number;
      active: boolean;
      is_core: boolean;
    }[];

    return rows
      .filter((r) => includeInactive || r.active)
      .map((r) => ({
        id: r.id,
        slug: r.slug,
        path: `/productos/${r.slug}`,
        title: r.title,
        summary: r.summary,
        description: r.description,
        price: Number(r.price),
        categoryId: r.category_id,
        categoryName: r.category_name,
        imageUrl: r.image_url,
        stock: Number(r.stock),
        active: Boolean(r.active),
        isCore: Boolean(r.is_core),
      }));
  }

  const catMap = new Map(getLocalCategories().map((c) => [c.id, c.name]));
  return getLocalProducts()
    .filter((p) => includeInactive || p.active)
    .map((p) => ({
      ...p,
      path: `/productos/${p.slug}`,
      categoryName: catMap.get(p.categoryId) ?? "Accesorios",
    }));
}

export async function getProductBySlugOrId(slugOrId: string): Promise<StoreProductRecord | null> {
  const all = await listProducts({ includeInactive: true });
  return all.find((p) => p.slug === slugOrId || p.id === slugOrId) ?? null;
}

export interface ProductInput {
  title: string;
  summary: string;
  description?: string;
  price: number;
  categoryId: string;
  imageUrl?: string;
  stock: number;
  active?: boolean;
}

export function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  return (
    trimmed.startsWith("/images/") ||
    trimmed.startsWith("https://")
  );
}

export async function createProduct(
  input: ProductInput,
): Promise<{ ok: true; product: StoreProductRecord } | { ok: false; status: number; error: string }> {
  const title = input.title.trim();
  const summary = input.summary.trim();
  const description = (input.description ?? summary).trim().slice(0, 600);
  const price = Math.trunc(Number(input.price));
  const stock = Math.max(0, Math.min(999, Math.trunc(Number(input.stock))));
  const imageUrl = input.imageUrl?.trim() || "/images/products/soporte-aluminio-1.webp";

  if (title.length < 3 || title.length > 100) {
    return { ok: false, status: 400, error: "El nombre del producto debe tener entre 3 y 100 caracteres." };
  }
  if (summary.length < 5 || summary.length > 220) {
    return { ok: false, status: 400, error: "Agrega un resumen breve (5 a 220 caracteres)." };
  }
  if (!Number.isFinite(price) || price < 500 || price > 9_999_990) {
    return { ok: false, status: 400, error: "El precio CLP debe estar entre $500 y $9.999.990." };
  }
  if (!isSafeImageUrl(imageUrl)) {
    return { ok: false, status: 400, error: "La imagen debe ser una ruta /images/... o una URL https://." };
  }

  const categories = await listCategories();
  const category = categories.find((c) => c.id === input.categoryId);
  if (!category) {
    return { ok: false, status: 400, error: "Selecciona una categoría válida." };
  }

  const baseSlug = slugify(title) || `producto-${randomBytes(3).toString("hex")}`;
  const existing = await listProducts({ includeInactive: true });
  const slug = existing.some((p) => p.slug === baseSlug)
    ? `${baseSlug}-${randomBytes(2).toString("hex")}`
    : baseSlug;
  const id = slug;
  const active = input.active ?? true;

  if (isDatabaseConfigured()) {
    await ensureSchema();
    const sql = getSql();
    await sql`
      INSERT INTO products (id, slug, title, summary, description, price, category_id, image_url, stock, active, is_core)
      VALUES (${id}, ${slug}, ${title}, ${summary}, ${description}, ${price}, ${category.id}, ${imageUrl}, ${stock}, ${active}, false)
    `;
    await sql`
      INSERT INTO inventory (product_id, base_stock)
      VALUES (${id}, ${stock})
      ON CONFLICT (product_id) DO UPDATE SET base_stock = ${stock}, updated_at = now()
    `;
  } else {
    getLocalProducts().push({
      id,
      slug,
      title,
      summary,
      description,
      price,
      categoryId: category.id,
      imageUrl,
      stock,
      active,
      isCore: false,
    });
  }

  return {
    ok: true,
    product: {
      id,
      slug,
      path: `/productos/${slug}`,
      title,
      summary,
      description,
      price,
      categoryId: category.id,
      categoryName: category.name,
      imageUrl,
      stock,
      active,
      isCore: false,
    },
  };
}

export async function updateProduct(
  id: string,
  input: Partial<ProductInput>,
): Promise<{ ok: true; product: StoreProductRecord } | { ok: false; status: number; error: string }> {
  const existing = await getProductBySlugOrId(id);
  if (!existing) return { ok: false, status: 404, error: "Producto no encontrado." };

  const title = input.title !== undefined ? input.title.trim() : existing.title;
  const summary = input.summary !== undefined ? input.summary.trim() : existing.summary;
  const description = input.description !== undefined ? input.description.trim().slice(0, 600) : existing.description;
  const price = input.price !== undefined ? Math.trunc(Number(input.price)) : existing.price;
  const stock = input.stock !== undefined ? Math.max(0, Math.min(999, Math.trunc(Number(input.stock)))) : existing.stock;
  const imageUrl = input.imageUrl !== undefined ? input.imageUrl.trim() : existing.imageUrl;
  const categoryId = input.categoryId !== undefined ? input.categoryId : existing.categoryId;
  const active = input.active !== undefined ? Boolean(input.active) : existing.active;

  if (title.length < 3 || title.length > 100) {
    return { ok: false, status: 400, error: "El nombre del producto debe tener entre 3 y 100 caracteres." };
  }
  if (!Number.isFinite(price) || price < 500 || price > 9_999_990) {
    return { ok: false, status: 400, error: "Precio CLP inválido." };
  }
  if (!isSafeImageUrl(imageUrl)) {
    return { ok: false, status: 400, error: "URL de imagen inválida." };
  }

  const categories = await listCategories();
  const category = categories.find((c) => c.id === categoryId);
  if (!category) return { ok: false, status: 400, error: "Categoría inválida." };

  if (isDatabaseConfigured()) {
    await ensureSchema();
    const sql = getSql();
    await sql`
      UPDATE products
      SET title = ${title}, summary = ${summary}, description = ${description},
          price = ${price}, category_id = ${category.id}, image_url = ${imageUrl},
          stock = ${stock}, active = ${active}, updated_at = now()
      WHERE id = ${existing.id}
    `;
    await sql`
      INSERT INTO inventory (product_id, base_stock, updated_at)
      VALUES (${existing.id}, ${stock}, now())
      ON CONFLICT (product_id) DO UPDATE SET base_stock = ${stock}, updated_at = now()
    `;
  } else {
    const local = getLocalProducts().find((p) => p.id === existing.id);
    if (local) {
      local.title = title;
      local.summary = summary;
      local.description = description;
      local.price = price;
      local.categoryId = category.id;
      local.imageUrl = imageUrl;
      local.stock = stock;
      local.active = active;
    }
  }

  return {
    ok: true,
    product: {
      ...existing,
      title,
      summary,
      description,
      price,
      categoryId: category.id,
      categoryName: category.name,
      imageUrl,
      stock,
      active,
    },
  };
}

export async function deleteProduct(id: string): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const existing = await getProductBySlugOrId(id);
  if (!existing) return { ok: false, status: 404, error: "Producto no encontrado." };
  if (existing.isCore) {
    return {
      ok: false,
      status: 400,
      error: "Los productos base del catálogo no se eliminan; puedes desactivarlos o ajustar su stock.",
    };
  }

  if (isDatabaseConfigured()) {
    await ensureSchema();
    const sql = getSql();
    await sql`DELETE FROM products WHERE id = ${existing.id}`;
    await sql`DELETE FROM inventory WHERE product_id = ${existing.id}`;
    return { ok: true };
  }

  const list = getLocalProducts();
  const idx = list.findIndex((p) => p.id === existing.id);
  if (idx >= 0) list.splice(idx, 1);
  return { ok: true };
}
