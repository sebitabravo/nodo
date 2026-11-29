import { unitsLabel } from "./cart";

// Stock según la guardia de caja (flujo de n8n de la propuesta). Sin guardia conectada, el estado es
// "unknown" y la ficha lo dice; nunca se muestran contadores ni urgencia que no salgan de este reporte.

export type StockReport =
  | { status: "available"; units: number; checkedAt: string }
  | { status: "unavailable"; checkedAt: string }
  | { status: "unknown" };

export const STOCK: StockReport = { status: "unknown" };

export interface StockMessage {
  tone: "ok" | "limit" | "pending";
  text: string;
}

export function stockMessage(report: StockReport): StockMessage {
  switch (report.status) {
    case "available":
      return {
        tone: "ok",
        text: `${unitsLabel(report.units)} con el proveedor, según la guardia de caja (${report.checkedAt}).`,
      };
    case "unavailable":
      return {
        tone: "limit",
        text: `Sin stock confirmado desde el ${report.checkedAt}. En la tienda real el producto se oculta.`,
      };
    case "unknown":
      return {
        tone: "pending",
        text: "La guardia de caja todavía no está conectada: el stock se confirma antes de cada venta.",
      };
  }
}
