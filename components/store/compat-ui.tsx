import store from "./store.module.css";
import picker from "./picker.module.css";
import { PendingTag, Tag, TestLabel, type TagState } from "./ui";
import { VERDICT_TEXT, evidenceText, verdictFor, type CompatField, type CompatRow, type Evidence, type Verdict } from "@/lib/compat";

// Piezas de la compatibilidad compartidas por el selector (cliente) y la tabla (servidor).

const VERDICT_TAG: Record<Verdict, TagState> = { works: "spec", limits: "limit", unverified: "pending" };

const EVIDENCE_TAG: Record<Evidence["kind"], TagState> = { tested: "tested", spec: "spec", pending: "pending" };

export type FieldKey = keyof Pick<CompatRow, "videoMax" | "monitors" | "charging" | "ethernet">;

export const FIELD_LABELS: readonly (readonly [FieldKey, string])[] = [
  ["videoMax", "Salida de video con el hub"],
  ["monitors", "Monitores"],
  ["charging", "Carga PD"],
  ["ethernet", "Ethernet"],
];

export function FieldValue({ field }: { field: CompatField }) {
  if (field.status === "pending") return <PendingTag />;
  return (
    <span className={store.fieldValue}>
      {field.status === "limit" && <Tag state="limit">Con condición</Tag>}
      {field.text}
    </span>
  );
}

export function VerdictTag({ row }: { row: CompatRow }) {
  const verdict = verdictFor(row);
  return <Tag state={VERDICT_TAG[verdict]}>{VERDICT_TEXT[verdict]}</Tag>;
}

export function EvidenceLabel({ evidence }: { evidence: Evidence }) {
  return (
    <>
      <TestLabel state={EVIDENCE_TAG[evidence.kind]} /> <span className="caption-2">{evidenceText(evidence)}</span>
    </>
  );
}

// Estado de carga del selector: misma forma que el campo real, sin animación.
export function MacPickerSkeleton() {
  return (
    <div className={picker.picker} aria-hidden="true">
      <p className={`${picker.label} body-1`}>¿Funciona con mi Mac?</p>
      <div className={`${picker.inputGroup} ${picker.skeleton}`} />
    </div>
  );
}
