-- Esquema PostgreSQL completo para NODO en Neon (neon.tech) + Vercel Serverless Functions.
-- Idempotente: se puede ejecutar más de una vez sin perder datos existentes.

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'CUSTOMER' CHECK (role IN ('CUSTOMER', 'ADMIN')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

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
);

CREATE TABLE IF NOT EXISTS inventory (
  product_id TEXT PRIMARY KEY,
  base_stock INTEGER NOT NULL CHECK (base_stock >= 0 AND base_stock <= 999),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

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
);

CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL,
  title TEXT NOT NULL,
  qty INTEGER NOT NULL CHECK (qty > 0 AND qty <= 99),
  price INTEGER NOT NULL CHECK (price >= 0)
);

CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_flow_token ON orders (flow_token);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items (order_id);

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
);

CREATE INDEX IF NOT EXISTS idx_addresses_session_id ON addresses (session_id, created_at DESC);

CREATE TABLE IF NOT EXISTS cart_items (
  session_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  qty INTEGER NOT NULL CHECK (qty > 0 AND qty <= 99),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (session_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_cart_items_session_id ON cart_items (session_id);

CREATE TABLE IF NOT EXISTS favorites (
  session_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (session_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_favorites_session_id ON favorites (session_id, created_at DESC);

CREATE TABLE IF NOT EXISTS aftersales_cases (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('retracto', 'garantia')),
  remedy TEXT NOT NULL CHECK (remedy IN ('devolucion', 'cambio', 'reparacion')),
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Recibida' CHECK (status IN ('Recibida', 'En revisión', 'Resuelta')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_aftersales_order_id ON aftersales_cases (order_id, created_at DESC);

-- Semilla inicial de categorías y productos base.
INSERT INTO categories (id, name, slug, description) VALUES
  ('cat-conectividad', 'Conectividad', 'conectividad', 'Hubs USB-C y adaptadores verificados para Mac.'),
  ('cat-escritorio', 'Escritorio', 'escritorio', 'Soportes y organización ergonómica para MacBook.'),
  ('cat-cables', 'Cables', 'cables', 'Cables de video y datos para completar tu estación.')
ON CONFLICT (id) DO NOTHING;

INSERT INTO products (id, slug, title, summary, description, price, category_id, image_url, stock, active, is_core) VALUES
  ('tp-link-uh6120c', 'tp-link-uh6120c', 'Hub USB-C 6 en 1 TP-Link UH6120C', 'HDMI 4K a 60 Hz, Ethernet Gigabit, carga PD de 100 W y tres puertos USB de 5 Gbps.', 'Carcasa de aluminio, cable trenzado de 18 cm, 118,2 × 43 × 14,3 mm.', 34990, 'cat-conectividad', 'https://static.tp-link.com/upload/image-line/UH6120C_UN_1.0_overview_01_large_20240719054553f.jpg', 8, true, true),
  ('soporte-aluminio', 'soporte-aluminio', 'Soporte de aluminio para notebook', 'Eleva un MacBook sobre el escritorio.', 'Estructura abierta de aluminio anodizado con apoyo antideslizante.', 9990, 'cat-escritorio', '/images/products/soporte-aluminio-1.jpg', 6, true, true),
  ('cable-hdmi', 'cable-hdmi', 'Cable HDMI de 2 m', 'Conecta el hub con una pantalla HDMI.', 'Cable HDMI trenzado de 2 metros con conectores de aluminio.', 6990, 'cat-cables', '/images/products/cable-hdmi-1.jpg', 12, true, true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO inventory (product_id, base_stock) VALUES
  ('tp-link-uh6120c', 8),
  ('soporte-aluminio', 6),
  ('cable-hdmi', 12)
ON CONFLICT (product_id) DO NOTHING;
