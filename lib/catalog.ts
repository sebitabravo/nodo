// Catálogo de la maqueta. Las cifras del hub vienen de TP-Link y las de cada Mac de Apple.
// NODO todavía no prueba nada en un Mac real, así que ninguna fila dice "probado".

export const CONSULTED = "28 nov 2026";

export const SOURCES = {
  tplink: {
    label: "Ficha TP-Link UH6120C",
    url: "https://www.tp-link.com/en/products/details/uh6120c.html",
  },
  datasheet: {
    label: "Datasheet TP-Link UH6120C",
    url: "https://static.tp-link.com/upload/product-overview/2025/202501/20250122/UH6120C(UN)%201.0_datasheet.pdf",
  },
  apple2025: {
    label: "Apple: monitor externo en MacBook Air",
    url: "https://support.apple.com/guide/macbook-air/apd8cdd74f57/2025/mac/26",
  },
  apple2024: {
    label: "Apple: monitor externo en MacBook Air (2024)",
    url: "https://support.apple.com/guide/macbook-air/apd8cdd74f57/2024/mac/15",
  },
} as const;

export type SourceKey = keyof typeof SOURCES;

// Parámetro que lleva el Mac elegido del selector a la ficha.
export const MAC_PARAM = "mac";

export const PRODUCT = {
  id: "tp-link-uh6120c",
  path: "/productos/tp-link-uh6120c",
  brand: "TP-Link",
  model: "UH6120C",
  title: "Hub USB-C 6 en 1 TP-Link UH6120C",
  summary: "HDMI 4K a 60 Hz, Ethernet Gigabit, carga PD de 100 W y tres puertos USB de 5 Gbps.",
  price: 34990,
  build: "Carcasa de aluminio, cable trenzado de 18 cm, 118,2 × 43 × 14,3 mm.",
} as const;

// Anclaje veraz (punto 8 del Informe): precio público de otra tienda, con medio de pago y fecha.
// La cifra sale de la revisión de precios de la propuesta de NODO, no de una consulta propia.
export const REFERENCE_PRICE = {
  store: "Items Digital",
  amount: 35690,
  method: "transferencia",
  source: "la revisión de precios de la propuesta de NODO",
  reviewed: "28 nov 2026",
} as const;

export const BOX = {
  included: ["Hub UH6120C", "Guía de instalación rápida"],
  excluded: ["Cargador", "Cable HDMI"],
  source: "datasheet" as SourceKey,
} as const;

const clp = new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP" });

export function formatCLP(value: number): string {
  return clp.format(value);
}

export interface GalleryImage {
  src: string;
  alt: string;
}

// Fotos oficiales de referencia optimizadas localmente en WebP (sin DNS/TLS externo a static.tp-link.com).
export const GALLERY: readonly GalleryImage[] = [
  { src: "/images/products/uh6120c-1.webp", alt: "Hub TP-Link UH6120C con su cable USB-C trenzado, vista en ángulo" },
  { src: "/images/products/uh6120c-2.webp", alt: "Vista lateral del hub TP-Link UH6120C" },
  { src: "/images/products/uh6120c-3.webp", alt: "Extremo del hub con el puerto Ethernet RJ45 y dos USB-A" },
  { src: "/images/products/uh6120c-4.webp", alt: "Caja del hub TP-Link UH6120C" },
];

export const PHOTOS = { hero: GALLERY[0], ports: GALLERY[2] } as const;

// Cifras máximas declaradas por TP-Link, partidas para el momento "counter-rolls" de la home.
export const SPEC_FIGURES = [
  { label: "Un monitor por HDMI", prefix: "4K a ", value: "60", unit: "Hz" },
  { label: "Ethernet", prefix: "", value: "1", unit: "Gbps" },
  { label: "Entrada de carga PD", prefix: "", value: "100", unit: "W" },
  { label: "Cada puerto USB", prefix: "", value: "5", unit: "Gbps" },
] as const;

export interface Port {
  id: string;
  name: string;
  use: string;
  limit: string;
  source: SourceKey;
}

export const PORTS: readonly Port[] = [
  {
    id: "hdmi",
    name: "HDMI",
    use: "Conecta un monitor o un televisor.",
    limit: "Un solo monitor, hasta 4K a 60 Hz. Máximo declarado por TP-Link, sin probar en Mac.",
    source: "tplink",
  },
  {
    id: "rj45",
    name: "Ethernet RJ45",
    use: "Red cableada.",
    limit: "Hasta 1 Gbps. Sin driver en macOS 10.11.6 o posterior, según TP-Link.",
    source: "datasheet",
  },
  {
    id: "pd",
    name: "USB-C PD",
    use: "Entrada para tu cargador USB-C, que carga el Mac a través del hub.",
    limit: "Acepta hasta 100 W. TP-Link no publica cuánta potencia llega al Mac.",
    source: "datasheet",
  },
  {
    id: "usbc",
    name: "USB-C de datos",
    use: "Discos y accesorios USB-C.",
    limit: "Hasta 5 Gbps en el laboratorio de TP-Link; la velocidad real varía.",
    source: "datasheet",
  },
  {
    id: "usba",
    name: "2 × USB-A",
    use: "Teclado, mouse, pendrives y otros accesorios USB-A.",
    limit: "Hasta 5 Gbps cada uno en el laboratorio de TP-Link.",
    source: "datasheet",
  },
];

export function productHref(macId?: string): string {
  return macId ? `${PRODUCT.path}?${MAC_PARAM}=${encodeURIComponent(macId)}` : PRODUCT.path;
}

export const ACCESSORIES = [
  {
    id: "soporte-aluminio",
    path: "/productos/soporte-aluminio",
    title: "Soporte de aluminio para notebook",
    summary: "Eleva un MacBook sobre el escritorio.",
    price: 9990,
    category: "Escritorio",
    images: [
      {
        src: "/images/products/soporte-aluminio-1.webp",
        alt: "Soporte de aluminio anodizado para MacBook, vista en tres cuartos",
      },
      {
        src: "/images/products/soporte-aluminio-2.webp",
        alt: "Vista lateral del soporte de aluminio con inclinación ergonómica y espacio para cables",
      },
    ] as readonly GalleryImage[],
  },
  {
    id: "cable-hdmi",
    path: "/productos/cable-hdmi",
    title: "Cable HDMI de 2 m",
    summary: "Conecta el hub con una pantalla HDMI.",
    price: 6990,
    category: "Cables",
    images: [
      {
        src: "/images/products/cable-hdmi-1.webp",
        alt: "Cable HDMI trenzado de 2 metros con conectores de aluminio",
      },
      {
        src: "/images/products/cable-hdmi-2.webp",
        alt: "Detalle de los conectores HDMI chapados y cubierta de aluminio",
      },
    ] as readonly GalleryImage[],
  },
] as const;

export const STORE_PRODUCTS = [{ ...PRODUCT, category: "Conectividad", images: GALLERY }, ...ACCESSORIES] as const;

export function productThumb(productId: string): GalleryImage {
  const found = STORE_PRODUCTS.find((product) => product.id === productId);
  return found?.images[0] ?? PHOTOS.hero;
}
