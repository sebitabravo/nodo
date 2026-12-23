# NODO

![Un escritorio con un portátil, un soporte y un concentrador USB frente a la cordillera.](public/compatibilidad.webp)

**¿Funciona este accesorio con mi Mac?** NODO cruza cada producto con una matriz de modelos y
chips para que puedas comprobar los puertos, la carga y el video antes de comprar.

[Ver la tienda](https://nodo-rho-eosin.vercel.app/) · [Comprobar compatibilidad](https://nodo-rho-eosin.vercel.app/compatibilidad) · [Ejecutar en local](#ejecución-local)

Tienda chilena desarrollada con Next.js, TypeScript y PostgreSQL. Incluye catálogo, carrito,
pagos con Flow.cl y gestión de pedidos. El modo local permite probar el recorrido sin credenciales externas.

## Video de presentación (16:9 · 60 s)

[![Ver video de presentación de NODO (16:9 · 1080p)](public/video/nodo-launch-poster.jpg)](https://nodo-rho-eosin.vercel.app/video/nodo-launch-16x9.mp4)

- **Ver en el navegador (MP4 1080p):** [nodo-rho-eosin.vercel.app/video/nodo-launch-16x9.mp4](https://nodo-rho-eosin.vercel.app/video/nodo-launch-16x9.mp4)
- **Archivo en el repositorio:** [`public/video/nodo-launch-16x9.mp4`](public/video/nodo-launch-16x9.mp4)

Recorrido real del producto y su arquitectura:
- `00:00` Portada editorial y propuesta de valor para Mac en Chile
- `00:09` Hardware real y galería sincronizada en 360° (Hub UH6120C, soporte de aluminio y cable HDMI)
- `00:18` Verificador en vivo de 23 modelos de Mac, carro lateral y checkout chileno con RUT y Flow.cl
- `00:29` Flujo automatizado detrás de cada pago: Flow.cl → Neon PostgreSQL → contrato Ley 19.496 (Resend) → orden `blindDropship` firmada con `HMAC-SHA256` al proveedor nacional
- `00:46` Centro de control `/admin/pedidos` y `/admin/economia` (margen unitario y guardia de caja)

## Funcionalidades principales

- **Portada editorial con recorrido interactivo:** transición progresiva en scroll con clips MP4 locales bajo demanda, pósters WebP y selector de compatibilidad integrado.
- **Selector y configurador «¿Funciona con mi Mac?» (`/compatibilidad`):** matriz verificada por modelo y chip de Mac con fuentes oficiales de Apple y TP-Link, más configurador de escritorio con reglas de compatibilidad.
- **Catálogo y fichas de producto (`/productos`, `/productos/tp-link-uh6120c`, `/productos/[slug]`):** búsqueda, filtros por categoría, ordenamiento, guardados y datos estructurados Schema.org JSON-LD.
- **Autenticación y roles (`/ingresar`, `/registro`, `/cuenta`):** contraseñas con `scrypt` + salt, cookies `HttpOnly` firmadas con HMAC-SHA256, control de acceso `CUSTOMER` / `ADMIN` y rate limiting contra fuerza bruta.
- **Carrito y checkout chileno (`/carro`, `/checkout`, `/direcciones`):** drawer lateral/inferior responsivo, alertas de stock, validación de RUT (módulo 11), despacho dinámico por región de Chile y vista previa del correo de confirmación con copia íntegra del contrato.
- **Integración Flow.cl API v1 (`/checkout/flow`, `/checkout/exito`, `/checkout/cancelado`, `/api/flow/*`):** firma oficial `HMAC-SHA256`, webhook de confirmación y modo sandbox demo cuando no hay credenciales productivas configuradas.
- **Dropshipping automatizado con proveedor nacional (`lib/supplier-dispatch.ts`, `/api/admin/supplier`):** al acreditarse un pago en Flow.cl, genera la Orden de Compra en formato `blindDropship` (sin precios públicos) y la despacha automáticamente por correo (Resend) y/o webhook HTTPS firmado con `X-NODO-Signature` (HMAC-SHA256 + filtro SSRF), con respaldo de copia en 1 clic.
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

## Licencia

El código se publica bajo licencia [MIT](LICENSE). Las marcas y las imágenes y videos de productos en `public/` pertenecen a sus dueños y no están cubiertos por ella.
