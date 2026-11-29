import { neon } from "@neondatabase/serverless";
import { ACCESSORIES, PHOTOS, PRODUCT } from "./catalog";
import { DEFAULT_DEMO_STOCK } from "./demo-orders";

// Cliente Postgres solo-servidor para Neon (neon.tech) sobre Vercel Functions.
// Nunca se importa desde componentes cliente ni expone DATABASE_URL al navegador.

export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim();
  return Boolean(url && (url.startsWith("postgres://") || url.startsWith("postgresql://")));
}

export function getSql() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error("DATABASE_URL no está configurada.");
  }
  return neon(url);
}

let schemaReady: Promise<void> | null = null;

// Bootstrap idempotente: crea o actualiza las tablas si aún no existen en Neon.
export async function ensureSchema(): Promise<void> {
  if (!isDatabaseConfigured()) return;
  if (!schemaReady) {
    schemaReady = (async () => {
      const sql = getSql();
      await sql`
        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          email TEXT UNIQUE NOT NULL,
          password_hash TEXT NOT NULL,
          role TEXT NOT NULL DEFAULT 'CUSTOMER' CHECK (role IN ('CUSTOMER', 'ADMIN')),
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS categories (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          slug TEXT UNIQUE NOT NULL,
          description TEXT NOT NULL DEFAULT '',
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS products (
          id TEXT PRIMARY KEY,
          slug TEXT UNIQUE NOT NULL,
          title TEXT NOT NULL,
          summary TEXT NOT NULL,
          description TEXT NOT NULL DEFAULT '',
          price INTEGER NOT NULL CHECK (price >= 0),
          category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
          image_url TEXT NOT NULL,
          stock INTEGER NOT NULL DEFAULT 5 CHECK (stock >= 0 AND stock <= 999),
          active BOOLEAN NOT NULL DEFAULT true,
          is_core BOOLEAN NOT NULL DEFAULT false,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS inventory (
          product_id TEXT PRIMARY KEY,
          base_stock INTEGER NOT NULL CHECK (base_stock >= 0 AND base_stock <= 999),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS orders (
          id TEXT PRIMARY KEY,
          user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          subtotal INTEGER NOT NULL CHECK (subtotal >= 0),
          shipping INTEGER NOT NULL CHECK (shipping >= 0),
          state TEXT NOT NULL CHECK (state IN ('Confirmado', 'Preparando', 'Despachado', 'Entregado', 'Cancelado')),
          payment_method TEXT NOT NULL CHECK (payment_method IN ('card', 'transfer')),
          payment_status TEXT NOT NULL DEFAULT 'paid' CHECK (payment_status IN ('pending', 'paid', 'rejected', 'annulled')),
          payment_environment TEXT CHECK (payment_environment IN ('demo', 'sandbox', 'production')),
          flow_token TEXT,
          flow_order TEXT,
          customer_email TEXT,
          destination TEXT,
          notes TEXT
        )
      `;
      await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS user_id TEXT REFERENCES users(id) ON DELETE SET NULL`;
      await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_status TEXT NOT NULL DEFAULT 'paid'`;
      await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_environment TEXT
        CHECK (payment_environment IN ('demo', 'sandbox', 'production'))`;
      await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS flow_token TEXT`;
      await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS flow_order TEXT`;
      await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS customer_email TEXT`;
      await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS supplier_status TEXT NOT NULL DEFAULT 'pending'`;
      await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS supplier_channel TEXT`;
      await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS supplier_ref TEXT`;
      await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS supplier_dispatched_at TIMESTAMPTZ`;

      await sql`
        CREATE TABLE IF NOT EXISTS supplier_config (
          id TEXT PRIMARY KEY,
          supplier_name TEXT NOT NULL DEFAULT 'Proveedor nacional Chile',
          supplier_email TEXT NOT NULL DEFAULT '',
          supplier_webhook_url TEXT NOT NULL DEFAULT '',
          auto_dispatch BOOLEAN NOT NULL DEFAULT true,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;
      await sql`
        INSERT INTO supplier_config (id, supplier_name, supplier_email, supplier_webhook_url, auto_dispatch)
        VALUES ('default', 'Proveedor nacional Chile', '', '', true)
        ON CONFLICT (id) DO NOTHING
      `;

      await sql`
        CREATE TABLE IF NOT EXISTS order_items (
          id SERIAL PRIMARY KEY,
          order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
          product_id TEXT NOT NULL,
          title TEXT NOT NULL,
          qty INTEGER NOT NULL CHECK (qty > 0 AND qty <= 99),
          price INTEGER NOT NULL CHECK (price >= 0)
        )
      `;
      await sql`CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders (created_at DESC)`;
      await sql`CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders (user_id, created_at DESC)`;
      await sql`CREATE INDEX IF NOT EXISTS idx_orders_flow_token ON orders (flow_token)`;
      await sql`CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items (order_id)`;

      await sql`
        CREATE TABLE IF NOT EXISTS addresses (
          id TEXT PRIMARY KEY,
          session_id TEXT NOT NULL,
          label TEXT NOT NULL,
          region TEXT NOT NULL,
          comuna TEXT NOT NULL,
          street TEXT NOT NULL,
          unit TEXT NOT NULL DEFAULT '',
          is_default BOOLEAN NOT NULL DEFAULT false,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;
      await sql`CREATE INDEX IF NOT EXISTS idx_addresses_session_id ON addresses (session_id, created_at DESC)`;

      await sql`
        CREATE TABLE IF NOT EXISTS cart_items (
          session_id TEXT NOT NULL,
          product_id TEXT NOT NULL,
          qty INTEGER NOT NULL CHECK (qty > 0 AND qty <= 99),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          PRIMARY KEY (session_id, product_id)
        )
      `;
      await sql`CREATE INDEX IF NOT EXISTS idx_cart_items_session_id ON cart_items (session_id)`;

      await sql`
        CREATE TABLE IF NOT EXISTS favorites (
          session_id TEXT NOT NULL,
          product_id TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          PRIMARY KEY (session_id, product_id)
        )
      `;
      await sql`CREATE INDEX IF NOT EXISTS idx_favorites_session_id ON favorites (session_id, created_at DESC)`;
      await sql`
        CREATE TABLE IF NOT EXISTS aftersales_cases (
          id TEXT PRIMARY KEY,
          order_id TEXT NOT NULL,
          kind TEXT NOT NULL CHECK (kind IN ('retracto', 'garantia')),
          remedy TEXT NOT NULL CHECK (remedy IN ('devolucion', 'cambio', 'reparacion')),
          reason TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'Recibida' CHECK (status IN ('Recibida', 'En revisión', 'Resuelta')),
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;
      await sql`CREATE INDEX IF NOT EXISTS idx_aftersales_order_id ON aftersales_cases (order_id, created_at DESC)`;

      const seedCategories = [
        { id: "cat-conectividad", name: "Conectividad", slug: "conectividad", description: "Hubs USB-C y adaptadores verificados para Mac." },
        { id: "cat-escritorio", name: "Escritorio", slug: "escritorio", description: "Soportes y organización ergonómica para MacBook." },
        { id: "cat-cables", name: "Cables", slug: "cables", description: "Cables de video y datos para completar tu estación." },
      ];
      for (const cat of seedCategories) {
        await sql`
          INSERT INTO categories (id, name, slug, description)
          VALUES (${cat.id}, ${cat.name}, ${cat.slug}, ${cat.description})
          ON CONFLICT (id) DO NOTHING
        `;
      }

      const seedProducts = [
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
        })),
      ];
      for (const prod of seedProducts) {
        await sql`
          INSERT INTO products (id, slug, title, summary, description, price, category_id, image_url, stock, active, is_core)
          VALUES (${prod.id}, ${prod.slug}, ${prod.title}, ${prod.summary}, ${prod.description}, ${prod.price}, ${prod.categoryId}, ${prod.imageUrl}, ${prod.stock}, true, true)
          ON CONFLICT (id) DO NOTHING
        `;
      }

      for (const [productId, baseStock] of Object.entries(DEFAULT_DEMO_STOCK)) {
        await sql`
          INSERT INTO inventory (product_id, base_stock)
          VALUES (${productId}, ${baseStock})
          ON CONFLICT (product_id) DO NOTHING
        `;
      }
    })().catch((err) => {
      schemaReady = null;
      throw err;
    });
  }
  await schemaReady;
}
