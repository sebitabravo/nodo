import { PLAN } from "@/lib/economics";
import type { ReactNode } from "react";
import styles from "./store.module.css";
import { CONSULTED, PRODUCT, SOURCES, formatCLP, type SourceKey } from "@/lib/catalog";

export const PRICE = formatCLP(PRODUCT.price);

export type TagState = "tested" | "spec" | "limit" | "pending";

const LABEL_TEXT: Record<TagState, string> = {
  tested: "Probado",
  spec: "Según ficha",
  limit: "Con condición",
  pending: "Por verificar",
};

const CHECK_PATHS = ["M3.5 8.5l3 3 6-7"];

const ICON_PATHS: Record<TagState, readonly string[]> = {
  tested: CHECK_PATHS,
  spec: CHECK_PATHS,
  limit: ["M8 4v5", "M8 12h.01"],
  pending: ["M6 6.2a2 2 0 1 1 2.8 1.8c-.5.3-.8.7-.8 1.3v.4", "M8 12h.01"],
};

function TagIcon({ state }: { state: TagState }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={styles.tagIcon}>
      {ICON_PATHS[state].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

// Etiqueta rectangular de DESIGN.md: el estado siempre va en palabras, nunca solo en color.
export function Tag({ state, children, print = false }: { state: TagState; children: ReactNode; print?: boolean }) {
  return (
    <span className={`${styles.tag} ${print ? styles.print : ""}`} data-state={state}>
      <TagIcon state={state} />
      {children}
    </span>
  );
}

export function TestLabel({ state, print = false }: { state: TagState; print?: boolean }) {
  return (
    <Tag state={state} print={print}>
      {LABEL_TEXT[state]}
    </Tag>
  );
}

export function CrossIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={styles.icon}>
      <path d="M4.5 4.5l7 7m-7 0l7-7" />
    </svg>
  );
}

export function PendingTag({ children = "Pendiente" }: { children?: ReactNode }) {
  return <Tag state="pending">{children}</Tag>;
}

export function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a className={styles.source} href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}

export function SourceNote({ source }: { source: SourceKey }) {
  const { label, url } = SOURCES[source];
  return (
    <ExternalLink href={url}>
      {label}, consultado el {CONSULTED}
    </ExternalLink>
  );
}

export function PriceLine() {
  return (
    <p className={styles.price}>
      <span className={styles.priceValue}>{PRICE}</span>
      <span className={styles.priceNote}>IVA incluido · Despacho estimado {formatCLP(PLAN.shippingReference)}.</span>
    </p>
  );
}
