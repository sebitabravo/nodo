export const AFTERSALES_STORAGE_KEY = "nodo-aftersales-v1";
export const AFTERSALES_CHANGE = "nodo:aftersales";

export type AftersalesKind = "retracto" | "garantia";
export type WarrantyRemedy = "devolucion" | "cambio" | "reparacion";
export type AftersalesStatus = "Recibida" | "En revisión" | "Resuelta";

export interface AftersalesCase {
  id: string;
  orderId: string;
  kind: AftersalesKind;
  remedy: WarrantyRemedy;
  reason: string;
  status: AftersalesStatus;
  createdAt: number;
}

export function aftersalesKindLabel(kind: AftersalesKind): string {
  return kind === "retracto" ? "Retracto legal (10 días)" : "Garantía legal (6 meses)";
}

export function remedyLabel(remedy: WarrantyRemedy): string {
  switch (remedy) {
    case "cambio":
      return "Cambio de producto";
    case "reparacion":
      return "Reparación";
    default:
      return "Devolución del dinero";
  }
}

export function parseAftersales(raw: string): AftersalesCase[] {
  try {
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data.filter(
      (entry): entry is AftersalesCase =>
        Boolean(entry) &&
        typeof entry.id === "string" &&
        typeof entry.orderId === "string" &&
        (entry.kind === "retracto" || entry.kind === "garantia") &&
        (entry.remedy === "devolucion" || entry.remedy === "cambio" || entry.remedy === "reparacion") &&
        typeof entry.reason === "string" &&
        Number.isFinite(entry.createdAt),
    );
  } catch {
    return [];
  }
}

export function aftersalesSnapshot(): string {
  try {
    return window.localStorage.getItem(AFTERSALES_STORAGE_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

export function saveAftersales(cases: readonly AftersalesCase[]) {
  window.localStorage.setItem(AFTERSALES_STORAGE_KEY, JSON.stringify(cases));
  window.dispatchEvent(new Event(AFTERSALES_CHANGE));
}
