# Despliegue en Vercel + Neon (neon.tech) + Flow.cl + Vercel Serverless API

NODO funciona en **modo dual automático**:
- **Sin variables de entorno (local o preview rápido):** opera como prototipo full funcional (cuentas demo `admin@nodo.cl` / `cliente@nodo.cl`, CRUD de productos/categorías, carro, favoritos, direcciones y pasarela **Flow Sandbox Demo** firmada).
- **Con Neon + Flow configurados en Vercel:** los mismos Route Handlers (`app/api/**`) persisten todo en **Neon PostgreSQL** (`@neondatabase/serverless`) y procesan pagos reales contra **Flow.cl API v1** (`sandbox.flow.cl/api` o `www.flow.cl/api`) con firma **HMAC-SHA256**.

## 1. Arquitectura de la API en Vercel (`app/api/**`)

| Endpoint | Métodos | Función |
| --- | --- | --- |
| `/api/health` | `GET` | Verifica runtime Vercel y conectividad real a Neon (`SELECT 1`). |
| `/api/auth/register`, `login`, `logout`, `me` | `POST`, `GET` | Registro y login con hash `scrypt` + cookie `HttpOnly` firmada (`HMAC-SHA256`) y roles `CUSTOMER` / `ADMIN`. |
| `/api/products`, `/api/products/[id]` | `GET`, `POST`, `PUT`, `DELETE` | Catálogo dinámico público (`GET`) y CRUD protegido por rol `ADMIN`. |
| `/api/categories`, `/api/categories/[id]` | `GET`, `POST`, `DELETE` | Listado público de categorías y gestión CRUD protegida por rol `ADMIN`. |
| `/api/admin/users` | `GET`, `POST`, `PATCH` | Gestión de usuarios y asignación de roles (`ADMIN`). |
| `/api/flow/create` | `POST` | Crea el pedido (precios recalculados en servidor) y llama a Flow `POST /payment/create` firmado con `HMAC-SHA256` (o pasarela demo `/checkout/flow` si no hay llaves). |
| `/api/flow/confirmation` | `POST` | Webhook oficial `urlConfirmation` de Flow: consulta `GET /payment/getStatus` y actualiza el pedido de forma idempotente. |
| `/api/flow/return` | `GET`, `POST` | Callback `urlReturn` de Flow: verifica estado y redirige a `/checkout/exito` (estado `2`) o `/checkout/cancelado` (`3` / `4`). |
| `/api/orders`, `/api/orders/[id]` | `GET`, `POST`, `PATCH` | Historial, comprobante individual y avance/cancelación de pedidos. |
| `/api/operacion/stats` | `GET` | Métricas operativas (ingresos, conteo por estado, productos pedidos, stock bajo). |
| `/api/inventory` | `GET`, `PATCH` | Consulta, ajuste o restablecimiento de stock base. |
| `/api/cart`, `/api/favorites`, `/api/addresses`, `/api/addresses/[id]` | `GET`, `POST`, `PUT`, `DELETE` | Persistencia por sesión (`HttpOnly` `nodo_sid`) en Neon o respaldo local. |
| `/api/catalog`, `/api/compat` | `GET` | Catálogo JSON estructurado y motor de compatibilidad por Mac (`?mac=<id>`). |

## 2. Variables de entorno en Vercel

1. **Neon (`neon.tech`):**
   - `DATABASE_URL` = `postgresql://...?sslmode=require` (o vía integración oficial de Neon en Vercel Marketplace).
2. **Autenticación:**
   - `AUTH_SECRET` = cadena aleatoria de al menos 32 caracteres para firmar cookies `HttpOnly`.
3. **Flow.cl (Sandbox o Producción):**
   - `FLOW_ENV` = `sandbox` para pruebas en `https://sandbox.flow.cl/api` o `production` para pagos reales en `https://www.flow.cl/api`. Déjalo vacío para usar el simulador local cuando no haya llaves.
   - `FLOW_API_KEY` = tu API Key desde la cuenta Flow del mismo ambiente.
   - `FLOW_SECRET_KEY` = tu Secret Key para firmar los parámetros con `HMAC-SHA256`.
   - `SITE_URL` = tu dominio público en Vercel (`https://tu-tienda.vercel.app`) para `urlConfirmation` y `urlReturn`.
   - En Sandbox, crea la cuenta en `sandbox.flow.cl` y guarda credenciales sensibles en Vercel. La aplicación redirige a la página hospedada por Flow. Webpay en Sandbox acepta la tarjeta `4051885600446623`, cualquier vencimiento y CVV `123`. En la simulación del banco usa RUT `11111111-1` y clave `123`.
   - Si no hay llaves ni `FLOW_ENV`, se activa el simulador local. Una configuración incompleta deja el pago desactivado para evitar cobros o confirmaciones incorrectas.
4. **Correos transaccionales e indexación (opcionales):**
   - `RESEND_API_KEY` = API key de Resend para enviar automáticamente el correo de confirmación con copia íntegra del contrato al confirmarse el pago en `/api/flow/confirmation`.
   - `EMAIL_FROM` = remitente verificado (ej. `NODO <pedidos@nodo.cl>`).
   - `SITE_INDEXABLE` = `true` para habilitar indexación en buscadores (`robots`).
5. **Inicializar tablas (una sola vez; la API también ejecuta `ensureSchema()` automáticamente):**
   ```bash
   pnpm db:init
   ```
   O pega [`db/schema.sql`](../db/schema.sql) en el SQL Editor de Neon.
