import { CONSULTED, SOURCES } from "./catalog";
import type { CompatField, CompatRow, MacFamily } from "./compat";

// Filas "según ficha": monitores y cargador vienen de la ficha técnica de Apple de cada modelo
// (support.apple.com, consultadas el 28 nov 2026); salida de video, Ethernet y entrada PD, del datasheet
// de TP-Link. Ninguna fila está probada por NODO todavía.

const VIDEO: CompatField = { text: "4K a 60 Hz", status: "ok" };
const ETHERNET: CompatField = { text: "1 Gbps", status: "ok" };
const DESKTOP: CompatField = { text: "No aplica: equipo de escritorio", status: "na" };
const SLOW_CHARGE: CompatField = { text: "Más lenta: trae 140 W y el hub acepta 100 W", status: "limit" };
const AIR_M3_MONITORS: CompatField = { text: "1 por el hub · un 2.º solo con la tapa cerrada", status: "limit" };

function monitors(total: string): CompatField {
  return { text: `1 por el hub · ${total}`, status: "ok" };
}

function charge(adapter: string): CompatField {
  return { text: `Sí · trae ${adapter}`, status: "ok" };
}

interface RowInput {
  id: string;
  family: MacFamily;
  model: string;
  chip: string;
  appleId: string;
  monitors: CompatField;
  charging: CompatField;
}

function row(input: RowInput): CompatRow {
  return {
    id: input.id,
    family: input.family,
    model: input.model,
    chip: input.chip,
    videoMax: VIDEO,
    monitors: input.monitors,
    charging: input.charging,
    ethernet: ETHERNET,
    evidence: {
      kind: "spec",
      sources: [
        { label: `Apple: especificaciones de ${input.model}`, url: `https://support.apple.com/en-us/${input.appleId}` },
        SOURCES.datasheet,
      ],
      consulted: CONSULTED,
    },
  };
}

const ONE_TOTAL = "1 externo en total";
const TWO_TOTAL = "hasta 2 externos";

export const COMPAT_ROWS: readonly CompatRow[] = [
  row({
    id: "air-m1",
    family: "MacBook Air",
    model: "MacBook Air (2020)",
    chip: "M1",
    appleId: "111883",
    monitors: monitors(ONE_TOTAL),
    charging: charge("30 W"),
  }),
  row({
    id: "air-13-m2",
    family: "MacBook Air",
    model: "MacBook Air 13 pulgadas (2022)",
    chip: "M2",
    appleId: "111867",
    monitors: monitors(ONE_TOTAL),
    charging: charge("30 W o 35 W"),
  }),
  row({
    id: "air-15-m2",
    family: "MacBook Air",
    model: "MacBook Air 15 pulgadas (2023)",
    chip: "M2",
    appleId: "111346",
    monitors: monitors(ONE_TOTAL),
    charging: charge("35 W"),
  }),
  row({
    id: "air-13-m3",
    family: "MacBook Air",
    model: "MacBook Air 13 pulgadas (2024)",
    chip: "M3",
    appleId: "118551",
    monitors: AIR_M3_MONITORS,
    charging: charge("30 W o 35 W"),
  }),
  row({
    id: "air-15-m3",
    family: "MacBook Air",
    model: "MacBook Air 15 pulgadas (2024)",
    chip: "M3",
    appleId: "118552",
    monitors: AIR_M3_MONITORS,
    charging: charge("35 W"),
  }),
  row({
    id: "air-13-m4",
    family: "MacBook Air",
    model: "MacBook Air 13 pulgadas (2025)",
    chip: "M4",
    appleId: "122209",
    monitors: monitors(TWO_TOTAL),
    charging: charge("30 W o 35 W"),
  }),
  row({
    id: "air-15-m4",
    family: "MacBook Air",
    model: "MacBook Air 15 pulgadas (2025)",
    chip: "M4",
    appleId: "122210",
    monitors: monitors(TWO_TOTAL),
    charging: charge("35 W"),
  }),
  row({
    id: "air-13-m5",
    family: "MacBook Air",
    model: "MacBook Air 13 pulgadas",
    chip: "M5",
    appleId: "126320",
    monitors: monitors(TWO_TOTAL),
    charging: charge("40 W (60 W máx.)"),
  }),
  row({
    id: "air-15-m5",
    family: "MacBook Air",
    model: "MacBook Air 15 pulgadas",
    chip: "M5",
    appleId: "126321",
    monitors: monitors(TWO_TOTAL),
    charging: charge("40 W (60 W máx.)"),
  }),
  row({
    id: "pro-14-m4",
    family: "MacBook Pro",
    model: "MacBook Pro 14 pulgadas (2024)",
    chip: "M4",
    appleId: "121552",
    monitors: monitors(TWO_TOTAL),
    charging: charge("70 W"),
  }),
  row({
    id: "pro-14-m4-pro",
    family: "MacBook Pro",
    model: "MacBook Pro 14 pulgadas (2024)",
    chip: "M4 Pro",
    appleId: "121553",
    monitors: monitors(TWO_TOTAL),
    charging: charge("70 W o 96 W"),
  }),
  row({
    id: "pro-14-m4-max",
    family: "MacBook Pro",
    model: "MacBook Pro 14 pulgadas (2024)",
    chip: "M4 Max",
    appleId: "121553",
    monitors: monitors("hasta 4 externos"),
    charging: charge("96 W"),
  }),
  row({
    id: "pro-16-m4-pro",
    family: "MacBook Pro",
    model: "MacBook Pro 16 pulgadas (2024)",
    chip: "M4 Pro",
    appleId: "121554",
    monitors: monitors(TWO_TOTAL),
    charging: SLOW_CHARGE,
  }),
  row({
    id: "pro-16-m4-max",
    family: "MacBook Pro",
    model: "MacBook Pro 16 pulgadas (2024)",
    chip: "M4 Max",
    appleId: "121554",
    monitors: monitors("hasta 4 externos"),
    charging: SLOW_CHARGE,
  }),
  row({
    id: "pro-14-m5",
    family: "MacBook Pro",
    model: "MacBook Pro 14 pulgadas",
    chip: "M5",
    appleId: "125405",
    monitors: monitors(TWO_TOTAL),
    charging: charge("70 W"),
  }),
  row({
    id: "pro-14-m5-pro",
    family: "MacBook Pro",
    model: "MacBook Pro 14 pulgadas",
    chip: "M5 Pro",
    appleId: "126318",
    monitors: monitors("hasta 3 externos"),
    charging: charge("70 W o 96 W"),
  }),
  row({
    id: "pro-14-m5-max",
    family: "MacBook Pro",
    model: "MacBook Pro 14 pulgadas",
    chip: "M5 Max",
    appleId: "126318",
    monitors: monitors("hasta 4 externos"),
    charging: charge("96 W"),
  }),
  row({
    id: "pro-16-m5-pro",
    family: "MacBook Pro",
    model: "MacBook Pro 16 pulgadas",
    chip: "M5 Pro",
    appleId: "126319",
    monitors: monitors("hasta 3 externos"),
    charging: SLOW_CHARGE,
  }),
  row({
    id: "pro-16-m5-max",
    family: "MacBook Pro",
    model: "MacBook Pro 16 pulgadas",
    chip: "M5 Max",
    appleId: "126319",
    monitors: monitors("hasta 4 externos"),
    charging: SLOW_CHARGE,
  }),
  row({
    id: "mini-m4",
    family: "Mac mini",
    model: "Mac mini (2024)",
    chip: "M4",
    appleId: "121555",
    monitors: monitors("hasta 3 pantallas"),
    charging: DESKTOP,
  }),
  row({
    id: "mini-m4-pro",
    family: "Mac mini",
    model: "Mac mini (2024)",
    chip: "M4 Pro",
    appleId: "121555",
    monitors: monitors("hasta 3 pantallas"),
    charging: DESKTOP,
  }),
  row({
    id: "imac-m4-4",
    family: "iMac",
    model: "iMac 24 pulgadas, cuatro puertos (2024)",
    chip: "M4",
    appleId: "121557",
    monitors: monitors(TWO_TOTAL),
    charging: DESKTOP,
  }),
  row({
    id: "imac-m4-2",
    family: "iMac",
    model: "iMac 24 pulgadas, dos puertos (2024)",
    chip: "M4",
    appleId: "121556",
    monitors: monitors(ONE_TOTAL),
    charging: DESKTOP,
  }),
];
