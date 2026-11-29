// Tabla de compatibilidad por modelo y chip: el diferencial de NODO.
// Regla del proyecto: un dato sin prueba ni fuente no entra; se muestra como pendiente.

export type FieldStatus = "ok" | "limit" | "pending" | "na";

export interface CompatField {
  text: string;
  status: FieldStatus;
}

export interface SourceRef {
  label: string;
  url: string;
}

export type Evidence =
  | { kind: "tested"; date: string }
  | { kind: "spec"; sources: readonly SourceRef[]; consulted: string }
  | { kind: "pending" };

export type MacFamily = "MacBook Air" | "MacBook Pro" | "Mac mini" | "iMac";

export interface CompatRow {
  id: string;
  family: MacFamily;
  model: string;
  chip: string;
  videoMax: CompatField;
  monitors: CompatField;
  charging: CompatField;
  ethernet: CompatField;
  evidence: Evidence;
}

export type Verdict = "works" | "limits" | "unverified";

export const VERDICT_TEXT: Record<Verdict, string> = {
  works: "Funciona",
  limits: "Funciona con límites",
  unverified: "Aún no verificado",
};

function fieldsOf(row: CompatRow): CompatField[] {
  return [row.videoMax, row.monitors, row.charging, row.ethernet];
}

// Sin evidencia, o con un dato pendiente, no se afirma nada: el veredicto es "aún no verificado".
export function verdictFor(row: CompatRow): Verdict {
  const fields = fieldsOf(row);
  if (row.evidence.kind === "pending" || fields.some((f) => f.status === "pending")) return "unverified";
  if (fields.some((f) => f.status === "limit")) return "limits";
  return "works";
}

export function evidenceText(evidence: Evidence): string {
  switch (evidence.kind) {
    case "tested":
      return `Probado por nosotros (${evidence.date})`;
    case "spec":
      return `Según ficha (consultada el ${evidence.consulted})`;
    case "pending":
      return "Pendiente: sin prueba ni fuente";
  }
}

export function isLaptop(row: CompatRow): boolean {
  return row.family === "MacBook Air" || row.family === "MacBook Pro";
}

export function rowLabel(row: CompatRow): string {
  return `${row.model} · ${row.chip}`;
}

export function findRow(rows: readonly CompatRow[], id: string | null | undefined): CompatRow | undefined {
  return id ? rows.find((row) => row.id === id) : undefined;
}

const FAMILIES: readonly MacFamily[] = ["MacBook Air", "MacBook Pro", "Mac mini", "iMac"];

export function groupByFamily(rows: readonly CompatRow[]): { family: MacFamily; rows: CompatRow[] }[] {
  return FAMILIES.map((family) => ({ family, rows: rows.filter((row) => row.family === family) })).filter(
    (group) => group.rows.length > 0,
  );
}

const fold = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

// Cada palabra de la búsqueda tiene que aparecer en la etiqueta: «air m2» encuentra «MacBook Air … · M2».
export function matchesQuery(label: string, query: string): boolean {
  const haystack = fold(label);
  return fold(query)
    .split(/\s+/)
    .filter(Boolean)
    .every((token) => haystack.includes(token));
}

export interface FamilySummary {
  total: number;
  limits: number;
  unverified: number;
}

export function summarize(rows: readonly CompatRow[]): FamilySummary {
  const verdicts = rows.map(verdictFor);
  return {
    total: rows.length,
    limits: verdicts.filter((v) => v === "limits").length,
    unverified: verdicts.filter((v) => v === "unverified").length,
  };
}
