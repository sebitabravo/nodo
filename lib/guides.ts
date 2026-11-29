import { CONSULTED, PRODUCT, SOURCES, type SourceKey } from "./catalog";

// Las dos guías base de NODO (§2 y §9): copy llano, técnico y veraz.
// Cada afirmación de compatibilidad cita la ficha de Apple o TP-Link, o se marca pendiente.

export interface GuideSection {
  id: string;
  heading: string;
  paragraphs: readonly string[];
  bullets?: readonly string[];
  note?: string;
}

export interface Guide {
  slug: string;
  path: string;
  title: string;
  summary: string;
  readingTime: string;
  updated: string;
  lead: string;
  sections: readonly GuideSection[];
  sources: readonly SourceKey[];
}

export const GUIDES: readonly Guide[] = [
  {
    slug: "como-saber-si-este-hub-funciona-con-tu-mac",
    path: "/guias/como-saber-si-este-hub-funciona-con-tu-mac",
    title: "Cómo saber si este hub funciona con tu Mac",
    summary: "Qué revisar en la ficha técnica de tu modelo antes de pagar: monitores externos, carga PD y puertos.",
    readingTime: "3 min de lectura",
    updated: CONSULTED,
    lead: `Comprar un hub USB-C para Mac no debería ser una apuesta. Antes de elegir el ${PRODUCT.title}, revisa cuatro puntos concretos contra la ficha técnica de Apple de tu modelo y el datasheet de TP-Link.`,
    sections: [
      {
        id: "modelo-y-chip",
        heading: "1. Identifica tu modelo exacto y el chip",
        paragraphs: [
          "En macOS abre el menú Apple (arriba a la izquierda) y entra a «Acerca de este Mac». Ahí verás el modelo (por ejemplo, MacBook Air de 13 pulgadas) y el chip (M1, M2, M3, M4 o M5).",
          "No basta con saber que es un MacBook Air o un MacBook Pro: el límite de monitores externos y la potencia del cargador incluido cambian según el chip y el tamaño de pantalla.",
        ],
      },
      {
        id: "monitores",
        heading: "2. Monitores externos: qué pone el hub y qué limita tu Mac",
        paragraphs: [
          "El TP-Link UH6120C tiene una sola salida HDMI, declarada por el fabricante hasta 4K a 60 Hz. No necesita drivers en macOS 10.11.6 o posterior según la ficha de TP-Link.",
          "Lo que define si puedes sumar un segundo monitor externo no es el hub, sino tu Mac:",
        ],
        bullets: [
          "MacBook Air M1 y M2: admiten 1 solo monitor externo, según Apple.",
          "MacBook Air M3: admite 1 monitor con la tapa abierta, o un segundo monitor solo con la tapa cerrada, según Apple.",
          "MacBook Air M4 y M5: admiten hasta 2 monitores externos con la tapa abierta, según Apple (el primero por el HDMI del hub y el segundo por otro puerto del Mac).",
          "MacBook Pro, Mac mini e iMac (M1 a M5): admiten al menos 1 monitor por el hub; el máximo total depende de si el chip es base, Pro o Max.",
        ],
        note: "Todas estas cifras provienen de las fichas técnicas oficiales de Apple y TP-Link consultadas el 28 nov 2026.",
      },
      {
        id: "carga-pd",
        heading: "3. Carga PD: revisa el cargador que trae tu Mac",
        paragraphs: [
          "El puerto USB-C PD del hub acepta una entrada de hasta 100 W según el datasheet de TP-Link. Enchufas ahí tu cargador USB-C y el hub alimenta el Mac mientras usas el resto de los puertos.",
          "Dos advertencias importantes que casi ninguna tienda dice:",
        ],
        bullets: [
          "Si tienes un MacBook Pro de 16 pulgadas (que Apple vende con cargador de 140 W), cargar a través del hub será más lento que enchufar directo al equipo.",
          "TP-Link declara 100 W de entrada, pero no publica cuántos watts efectivos llegan al Mac después del consumo propio del hub. Ese dato se medirá en el banco de prueba de NODO (pendiente).",
          "En Mac mini e iMac el puerto PD no se usa para alimentar el equipo porque se conectan directo a la corriente.",
        ],
      },
      {
        id: "ethernet-y-usb",
        heading: "4. Red cableada y puertos USB de datos",
        paragraphs: [
          "El hub suma 1 puerto Ethernet RJ45 de hasta 1 Gbps, 1 puerto USB-C de datos (5 Gbps) y 2 puertos USB-A (5 Gbps cada uno). Según TP-Link funciona sin instalar drivers en macOS 10.11.6 o posterior.",
          "Recuerda qué NO trae la caja: no incluye cargador USB-C ni cable HDMI. Si ya tienes ambos en tu escritorio, el hub encaja directo.",
        ],
      },
    ],
    sources: ["tplink", "datasheet", "apple2025", "apple2024"],
  },
  {
    slug: "3-errores-al-comprar-un-hub-usb-c",
    path: "/guias/3-errores-al-comprar-un-hub-usb-c",
    title: "3 errores al comprar un hub USB-C",
    summary: "Por qué tantos hubs terminan en un cajón: confusión con los monitores, carga más lenta de lo esperado y fichas sin límites.",
    readingTime: "3 min de lectura",
    updated: CONSULTED,
    lead: "La mayoría de las devoluciones de hubs USB-C no ocurren porque el equipo venga fallado, sino porque la ficha prometía «compatible con todo» sin explicar los límites reales del hardware.",
    sections: [
      {
        id: "error-1-monitores",
        heading: "Error 1: asumir que un hub agrega más monitores de los que tu Mac soporta",
        paragraphs: [
          "Un hub USB-C estándar transmite video por modo alternativo de DisplayPort a través de HDMI, pero no inventa soporte de pantallas que el chip del Mac no tiene.",
          "Si usas un MacBook Air M1 o M2, Apple especifica un máximo de 1 monitor externo. Si usas un MacBook Air M3, el segundo monitor externo funciona únicamente con la tapa del notebook cerrada. Ningún hub sin chip DisplayLink cambia ese límite de hardware.",
        ],
      },
      {
        id: "error-2-carga",
        heading: "Error 2: leer «PD 100 W» y creer que tu Mac recibirá 100 W netos",
        paragraphs: [
          "En las fichas técnicas de hubs USB-C, «PD 100 W» indica la potencia máxima de entrada que soporta el puerto, no necesariamente la potencia final que llega a la batería del Mac. El propio hub consume energía para mantener HDMI, Ethernet y los puertos USB activos.",
          "Además, en equipos que vienen con cargador de mayor potencia —como el MacBook Pro de 16 pulgadas con 140 W— cargar a través de un hub de 100 W funciona, pero más lento. En NODO marcamos ese límite explícitamente como «Funciona con límites» en el selector.",
        ],
      },
      {
        id: "error-3-cables-y-fuentes",
        heading: "Error 3: comprar sin confirmar qué trae la caja ni si el dato está probado",
        paragraphs: [
          "Es común abrir un hub y descubrir que necesitas aparte el cable HDMI (si quieres 4K a 60 Hz, que sea HDMI 2.0 o superior) o un cargador USB-C libre para dejar fijo en el escritorio.",
          "También desconfía de fichas sin fecha ni fuente que repiten promesas genéricas. Antes de pagar, revisa siempre si el vendedor muestra el datasheet oficial o una prueba real en video con fecha, y confirma el plazo de retracto (10 días en Chile) y la garantía legal de 6 meses.",
        ],
      },
    ],
    sources: ["tplink", "datasheet", "apple2025", "apple2024"],
  },
];

export function findGuide(slug: string): Guide | undefined {
  return GUIDES.find((g) => g.slug === slug);
}
