// Preguntas frecuentes compartidas: una sola redacción por pregunta en toda la tienda.
// Las respuestas resumen la tabla de compatibilidad (lib/compat-data.ts); si la tabla cambia, cambian acá.

export interface FaqItem {
  q: string;
  a: string;
}

const WORKS: FaqItem = {
  q: "¿Funciona con mi Mac?",
  a: "Búscalo en el selector: cada modelo y chip trae su veredicto y la fuente de cada dato. Hoy los datos vienen de las fichas de Apple y TP-Link; ningún Mac está probado por nosotros todavía.",
};

const MONITORS: FaqItem = {
  q: "¿Cuántos monitores puedo conectar?",
  a: "Uno por el HDMI del hub, hasta 4K a 60 Hz según TP-Link. Si tu Mac admite más monitores, los demás van por sus otros puertos. Los MacBook Air M1 y M2 admiten un solo monitor externo, y el M3 un segundo solo con la tapa cerrada, según Apple.",
};

const CHARGING: FaqItem = {
  q: "¿Carga mi Mac mientras lo uso?",
  a: "Sí: conecta tu cargador USB-C al puerto PD del hub, que acepta hasta 100 W. En el MacBook Pro de 16 pulgadas la carga es más lenta, porque Apple lo vende con un cargador de 140 W. TP-Link no publica cuánta potencia llega al Mac y todavía no lo medimos.",
};

const CHIPS: FaqItem = {
  q: "¿Funciona con Mac con chip M1 y posteriores?",
  a: "Sí, desde M1 hasta M5, según las fichas de Apple y TP-Link: el hub no necesita driver en macOS 10.11.6 o posterior. Lo que cambia entre modelos es cuántos monitores admite el Mac y con qué cargador viene.",
};

const OTHER_MACS: FaqItem = {
  q: "¿Sirve con MacBook Pro, Mac mini o iMac?",
  a: "Sí, según las fichas de Apple y TP-Link. En MacBook Pro de 16 pulgadas la carga es más lenta; en Mac mini e iMac la carga no aplica porque son equipos de escritorio.",
};

const DRIVERS: FaqItem = {
  q: "¿Tengo que instalar drivers?",
  a: "Según TP-Link, no: funciona sin driver en macOS 10.11.6 o posterior.",
};

const SHIPPING: FaqItem = {
  q: "¿Cuánto cuesta el despacho?",
  a: "Se cobra aparte, con la tarifa del courier para tu comuna. No hay envío gratis ni plazo universal. La tabla de tarifas está pendiente.",
};

const RETURNS: FaqItem = {
  q: "¿Qué pasa si no me sirve?",
  a: "Tienes 10 días desde que lo recibes para arrepentirte de la compra, y 6 meses de garantía legal para elegir entre devolución, cambio o reparación.",
};

const BOX: FaqItem = {
  q: "¿Qué trae la caja?",
  a: "El hub y una guía de instalación rápida. No incluye cargador ni cable HDMI.",
};

const APPLE: FaqItem = {
  q: "¿NODO es distribuidor oficial de Apple?",
  a: "No. NODO revende accesorios y revisa su compatibilidad con Mac.",
};

export const HOME_FAQ: readonly FaqItem[] = [WORKS, MONITORS, CHARGING, DRIVERS, SHIPPING, RETURNS, BOX, APPLE];

export const COMPAT_FAQ: readonly FaqItem[] = [MONITORS, CHARGING, CHIPS, OTHER_MACS];
