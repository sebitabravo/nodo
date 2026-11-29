import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@/styles/tokens.css";
import "@/styles/text.css";
import "./globals.css";
import { fontVariables } from "./fonts";
import AuthProvider from "@/components/store/AuthProvider";
import CartProvider from "@/components/store/CartProvider";
import DevTools from "@/components/store/DevTools";
import SiteFooter from "@/components/store/SiteFooter";
import SiteHeader from "@/components/store/SiteHeader";
import { isDatabaseConfigured } from "@/lib/db";

function resolveMetadataBase(): URL {
  const raw = process.env.SITE_URL?.trim() || process.env.VERCEL_URL?.trim();
  if (!raw) return new URL("http://localhost:3000");
  return new URL(raw.startsWith("http") ? raw : `https://${raw}`);
}

export const metadata: Metadata = {
  metadataBase: resolveMetadataBase(),
  title: {
    default: "NODO · Accesorios para Mac con compatibilidad revisada",
    template: "%s · NODO",
  },
  description: "Hub USB-C para Mac con compatibilidad revisada modelo por modelo, pago con Flow y la fuente de cada dato.",
  openGraph: {
    type: "website",
    locale: "es_CL",
    siteName: "NODO",
    title: "NODO · Accesorios para Mac con compatibilidad revisada",
    description: "Hub USB-C TP-Link UH6120C y complementos de escritorio para Mac con compatibilidad verificada por modelo y chip.",
    images: [{ url: "/video/poster-1.jpg", width: 1280, height: 720, alt: "Escritorio Mac con hub USB-C NODO" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "NODO · Accesorios para Mac con compatibilidad revisada",
    description: "Hub USB-C para Mac con compatibilidad revisada modelo por modelo y pago con Flow.",
    images: ["/video/poster-1.jpg"],
  },
  // Maqueta académica: no se indexa por defecto (habilitable con SITE_INDEXABLE=true).
  robots:
    process.env.SITE_INDEXABLE === "true"
      ? { index: true, follow: true, "max-image-preview": "large" }
      : { index: false, follow: false },
};

// La página pinta bajo el notch y cada borde fijo se separa con env(safe-area-inset-*). El teclado de
// Android achica el layout para que nada quede debajo. El zoom nunca se bloquea.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  // Mismo color que --p-bg: la barra de estado continúa el encabezado. NODO solo tiene tema claro.
  themeColor: "#0d0e11",
  colorScheme: "light",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const dbEnabled = isDatabaseConfigured();
  return (
    <html lang="es-CL" className={fontVariables} data-scroll-behavior="smooth">
      <body>
        <AuthProvider>
          <CartProvider dbEnabled={dbEnabled}>
            <SiteHeader />
            {children}
            <SiteFooter />
            <DevTools />
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
