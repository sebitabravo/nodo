import { ACCESSORIES, PRODUCT } from "./catalog";
import { evidenceText, findRow, isLaptop, verdictFor, type CompatRow } from "./compat";
import { COMPAT_ROWS } from "./compat-data";

// Configurador NODO según §6 del Informe de Evaluación 3:
// 1. Reglas duras (descarta dos monitores en el mismo hub o falta de evidencia).
// 2. Puntaje transparente: 70% cobertura del uso declarado + 30% utilidad del complemento.
// 3. Omite el cable HDMI si la persona ya tiene uno; solo sugiere soporte para MacBook.

export type DesiredMonitors = 0 | 1 | 2;

export interface ConfiguratorInput {
  macId: string;
  monitors: DesiredMonitors;
  needsEthernet: boolean;
  needsUsb: boolean;
  wantsStand: boolean;
  hasHdmiCable: boolean;
}

export interface RecommendedSku {
  id: string;
  title: string;
  price: number;
  reason: string;
  optional: boolean;
}

export interface ConfiguratorResult {
  mac: CompatRow | null;
  status: "recommended" | "limit" | "blocked" | "unknown";
  headline: string;
  explanation: string;
  score: number;
  coverageScore: number;
  complementScore: number;
  items: RecommendedSku[];
  omitted: string[];
  total: number;
}

export function evaluateSetup(input: ConfiguratorInput): ConfiguratorResult {
  const mac = findRow(COMPAT_ROWS, input.macId);
  if (!mac) {
    return {
      mac: null,
      status: "unknown",
      headline: "Elige tu modelo y chip de Mac",
      explanation: "Selecciona un equipo de la tabla para evaluar si el hub y los complementos encajan con tu uso.",
      score: 0,
      coverageScore: 0,
      complementScore: 0,
      items: [],
      omitted: [],
      total: 0,
    };
  }

  // Regla dura §6: dos monitores en el mismo hub quedan descartados aunque otros criterios puntúen bien.
  if (input.monitors === 2) {
    return {
      mac,
      status: "blocked",
      headline: "No sirve para conectar dos monitores en el mismo hub",
      explanation:
        "El TP-Link UH6120C tiene una sola salida HDMI. Para dos pantallas externas necesitas confirmar si tu Mac admite dos monitores y conectar el segundo en otro puerto del equipo o usar un dock distinto.",
      score: 0,
      coverageScore: 0,
      complementScore: 0,
      items: [],
      omitted: ["Regla dura aplicada: 1 salida HDMI física en el UH6120C."],
      total: 0,
    };
  }

  const verdict = verdictFor(mac);
  const needsHub = input.monitors === 1 || input.needsEthernet || input.needsUsb;
  const items: RecommendedSku[] = [];
  const omitted: string[] = [];

  if (needsHub) {
    const reasons: string[] = [];
    if (input.monitors === 1) reasons.push("1 monitor externo HDMI hasta 4K a 60 Hz");
    if (input.needsEthernet) reasons.push("Ethernet Gigabit RJ45 sin drivers en macOS");
    if (input.needsUsb) reasons.push("3 puertos USB de 5 Gbps (2 USB-A + 1 USB-C)");
    items.push({
      id: PRODUCT.id,
      title: PRODUCT.title,
      price: PRODUCT.price,
      reason: `Cubre: ${reasons.join(", ")}.`,
      optional: false,
    });
  } else {
    omitted.push("Hub UH6120C omitido: no marcaste monitor, Ethernet ni periféricos USB.");
  }

  const cable = ACCESSORIES.find((a) => a.id === "cable-hdmi")!;
  if (input.monitors === 1) {
    if (input.hasHdmiCable) {
      omitted.push("Cable HDMI de 2 m omitido porque ya tienes cable propio.");
    } else {
      items.push({
        id: cable.id,
        title: cable.title,
        price: cable.price,
        reason: "La caja del hub no incluye cable HDMI; resuelve la conexión con tu pantalla.",
        optional: true,
      });
    }
  }

  const stand = ACCESSORIES.find((a) => a.id === "soporte-aluminio")!;
  if (input.wantsStand) {
    if (isLaptop(mac)) {
      items.push({
        id: stand.id,
        title: stand.title,
        price: stand.price,
        reason: `Encaja con tu ${mac.model} y despeja espacio bajo el equipo para el hub y los cables.`,
        optional: true,
      });
    } else {
      omitted.push(`Soporte de aluminio omitido: no aplica a ${mac.model} (solo MacBook Air y Pro).`);
    }
  }

  // Puntaje transparente del §6: 70% cobertura del uso declarado + 30% utilidad del complemento.
  const declaredNeeds =
    (input.monitors === 1 ? 1 : 0) +
    (input.needsEthernet ? 1 : 0) +
    (input.needsUsb ? 1 : 0) +
    (input.wantsStand ? 1 : 0);
  const coveredNeeds =
    (input.monitors === 1 ? 1 : 0) +
    (input.needsEthernet ? 1 : 0) +
    (input.needsUsb ? 1 : 0) +
    (input.wantsStand && isLaptop(mac) ? 1 : 0);

  const coverageRatio = declaredNeeds === 0 ? 1 : coveredNeeds / declaredNeeds;
  const complementCount = items.filter((i) => i.optional).length;
  const complementRatio = complementCount > 0 ? 1 : needsHub ? 0.65 : 0;
  const coverageScore = Math.round(coverageRatio * 70);
  const complementScore = Math.round(complementRatio * 30);
  const score = items.length === 0 ? 0 : Math.min(100, coverageScore + complementScore);

  const total = items.reduce((sum, item) => sum + item.price, 0);

  const summaryDetail = `${mac.monitors.text}. Video: ${mac.videoMax.text}. (${evidenceText(mac.evidence)}).`;

  if (verdict === "unverified") {
    return {
      mac,
      status: "unknown",
      headline: `Compatibilidad por confirmar para ${mac.model} (${mac.chip})`,
      explanation: "Falta documentación verificada para prometer todas las funciones en este equipo.",
      score,
      coverageScore,
      complementScore,
      items,
      omitted,
      total,
    };
  }

  if (verdict === "limits") {
    return {
      mac,
      status: "limit",
      headline: `Configuración sugerida con límites para ${mac.model} (${mac.chip})`,
      explanation: `${summaryDetail} Revisa los límites de carga o pantalla en la tabla antes de pagar.`,
      score,
      coverageScore,
      complementScore,
      items,
      omitted,
      total,
    };
  }

  return {
    mac,
    status: "recommended",
    headline:
      items.length > 0
        ? `Configuración recomendada para ${mac.model} (${mac.chip})`
        : `Tu ${mac.model} (${mac.chip}) no requiere accesorios con estas opciones`,
    explanation: summaryDetail,
    score,
    coverageScore,
    complementScore,
    items,
    omitted,
    total,
  };
}
