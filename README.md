# NODO

E-commerce de accesorios de escritorio para Mac en Chile, construido con **Next.js 16 (App Router)**, **TypeScript**, **Neon Postgres** (modo dual con respaldo local para desarrollo/demo) y pasarela de pagos **Flow.cl API v1**.

## Funcionalidades principales

- **Portada editorial con recorrido interactivo:** transición progresiva en scroll con clips MP4 locales bajo demanda, pósters WebP y selector de compatibilidad integrado.
- **Selector y configurador «¿Funciona con mi Mac?» (`/compatibilidad`):** matriz verificada por modelo y chip de Mac con fuentes oficiales de Apple y TP-Link, más configurador de escritorio con reglas de compatibilidad.
- **Catálogo y fichas de producto (`/productos`, `/productos/tp-link-uh6120c`, `/productos/[slug]`):** búsqueda, filtros por categoría, ordenamiento, guardados y datos estructurados Schema.org JSON-LD.
- **Autenticación y roles (`/ingresar`, `/registro`, `/cuenta`):** contraseñas con `scrypt` + salt, cookies `HttpOnly` firmadas con HMAC-SHA256, control de acceso `CUSTOMER` / `ADMIN` y rate limiting contra fuerza bruta.
- **Carrito y checkout chileno (`/carro`, `/checkout`, `/direcciones`):** drawer lateral/inferior responsivo, alertas de stock, validación de RUT (módulo 11), despacho dinámico por región de Chile y vista previa del correo de confirmación con copia íntegra del contrato.
- **Integración Flow.cl API v1 (`/checkout/flow`, `/checkout/exito`, `/checkout/cancelado`, `/api/flow/*`):** firma oficial `HMAC-SHA256`, webhook de confirmación y modo sandbox demo cuando no hay credenciales productivas configuradas.
- **Pedidos y posventa (`/pedidos`, `/pedidos/[id]`):** seguimiento en 4 etapas, comprobante imprimible y solicitudes de retracto legal (10 días) y garantía legal (6 meses).
- **Panel de Administración (`/admin`, `/admin/productos`, `/admin/categorias`, `/admin/pedidos`, `/admin/economia`, `/admin/usuarios`):** KPIs, CRUD de productos y categorías, gestión de pedidos y solicitudes de posventa, inventario, exportación CSV y tablero de economía unitaria (compuertas G1–G4).

## Ejecución local

```bash
pnpm install
pnpm dev
```

Para probar con rendimiento de producción:

```bash
pnpm build
pnpm start
```

Abre [http://localhost:3000](http://localhost:3000).

## Verificación

```bash
pnpm typecheck
pnpm test
pnpm build
```

## Despliegue en Vercel + Neon + Flow.cl

Consulta [docs/deploy-vercel-neon.md](docs/deploy-vercel-neon.md) y `.env.example` para configurar `DATABASE_URL`, `AUTH_SECRET`, `FLOW_API_KEY`, `FLOW_SECRET_KEY` y `SITE_URL`.

## Estructura

- `app/`: páginas App Router y Route Handlers (`/api/*`).
- `components/`: módulos de interfaz (`home`, `store`, `product`, `checkout`, `auth`, `admin`).
- `lib/`: lógica de dominio (catálogo, compatibilidad, configurador, carrito, RUT, despacho regional, economía, autenticación, Flow.cl, rate limit) y tests con Vitest.
- `db/schema.sql`: esquema SQL para Neon Postgres.
- `styles/`: tokens de diseño (`tokens.css`) y escala tipográfica (`text.css`).
- `public/`: imágenes WebP optimizadas y clips MP4 del recorrido inicial.
