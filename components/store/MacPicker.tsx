"use client";

import { Combobox } from "@base-ui/react/combobox";
import Link from "next/link";
import { useState } from "react";
import styles from "./picker.module.css";
import store from "./store.module.css";
import { EvidenceLabel, FIELD_LABELS, FieldValue, VerdictTag, type FieldKey } from "./compat-ui";
import { CrossIcon, ExternalLink, TestLabel } from "./ui";
import { productHref } from "@/lib/catalog";
import { groupByFamily, matchesQuery, rowLabel, type CompatRow } from "@/lib/compat";
import { verdictEntry, type VerdictEntry } from "@/lib/verdict-entry";
import { COMPAT_ROWS } from "@/lib/compat-data";

interface Option {
  value: string;
  label: string;
  row: CompatRow;
}

interface Group {
  value: string;
  items: Option[];
}

const GROUPS: Group[] = groupByFamily(COMPAT_ROWS).map(({ family, rows }) => ({
  value: family,
  items: rows.map((row) => ({ value: row.id, label: rowLabel(row), row })),
}));

const OPTIONS = GROUPS.flatMap((group) => group.items);

// Monitores y carga son los datos que cambian entre modelos; video y Ethernet son iguales en todos.
const SUMMARY_FIELDS: readonly FieldKey[] = ["monitors", "charging"];

// Un veredicto preseleccionado no anima: ya entra con el stagger de la ficha.
const ENTRY_CLASS: Record<VerdictEntry, string> = {
  none: "",
  reveal: store.reveal,
  fadeIn: store.fadeIn,
};

function Caret() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={store.icon}>
      <path d="M4 6l4 4 4-4" />
    </svg>
  );
}


interface MacPickerProps {
  id: string;
  /** "summary" muestra monitores y carga; "full" los cuatro datos con sus fuentes. */
  detail: "summary" | "full";
  /** Enlace a la ficha con el modelo preseleccionado. */
  cta?: "primary" | "link";
  initialId?: string | null;
  onSelectMac?: (id: string | null) => void;
}

// El selector «¿funciona con mi Mac?»: elegir el Mac, ver el veredicto e ir a la ficha con ese modelo.
export default function MacPicker({ id, detail, cta, initialId, onSelectMac }: MacPickerProps) {
  const [selected, setSelected] = useState<Option | null>(
    () => OPTIONS.find((option) => option.value === initialId) ?? null,
  );
  const [entry, setEntry] = useState<VerdictEntry>("none");
  const row = selected?.row;
  const fields = detail === "full" ? FIELD_LABELS : FIELD_LABELS.filter(([key]) => SUMMARY_FIELDS.includes(key));

  return (
    <div className={styles.picker}>
      <Combobox.Root
        items={GROUPS}
        value={selected}
        onValueChange={(value) => {
          const next = (value as Option | null) ?? null;
          setEntry(verdictEntry(selected?.value ?? null, next?.value ?? null));
          setSelected(next);
          onSelectMac?.(next?.value ?? null);
        }}
        filter={(item: Option, query: string) => matchesQuery(item.label, query)}
        isItemEqualToValue={(a: Option, b: Option) => a.value === b.value}
        autoHighlight
      >
        <label htmlFor={id} className={`${styles.label} body-1`}>
          ¿Funciona con mi Mac?
        </label>
        <Combobox.InputGroup className={styles.inputGroup} data-band="paper">
          <Combobox.Input id={id} className={styles.input} placeholder="Escribe tu modelo o chip, por ejemplo «Air M2»" />
          <Combobox.Clear className={store.iconButton} aria-label="Borrar el Mac elegido">
            <CrossIcon />
          </Combobox.Clear>
          <Combobox.Trigger className={store.iconButton} aria-label="Ver todos los modelos">
            <Caret />
          </Combobox.Trigger>
        </Combobox.InputGroup>

        <Combobox.Portal>
          <Combobox.Positioner className={styles.positioner} sideOffset={6}>
            <Combobox.Popup className={styles.popup}>
              <Combobox.Empty className={`${styles.empty} body-6`}>
                Ningún Mac coincide con esa búsqueda. Prueba con el modelo o el chip, por ejemplo «Pro M4».
              </Combobox.Empty>
              <Combobox.List className={styles.list}>
                {(group: Group) => (
                  <Combobox.Group key={group.value} items={group.items} className={styles.group}>
                    <Combobox.GroupLabel className={styles.groupLabel}>{group.value}</Combobox.GroupLabel>
                    <Combobox.Collection>
                      {(option: Option) => (
                        <Combobox.Item key={option.value} value={option} className={styles.item}>
                          <span className="body-5">{option.row.model}</span>
                          <span className={styles.chip}>{option.row.chip}</span>
                        </Combobox.Item>
                      )}
                    </Combobox.Collection>
                  </Combobox.Group>
                )}
              </Combobox.List>
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      </Combobox.Root>

      <div aria-live="polite">
        {!row && (
          <p className={`${styles.prompt} body-6`}>
            <TestLabel state="spec" print />
            <span>
              {COMPAT_ROWS.length} modelos revisados contra las fichas de Apple y TP-Link. Elige el tuyo para ver el
              veredicto.
            </span>
          </p>
        )}

        {row && (
          <div key={row.id} className={`${styles.result} ${ENTRY_CLASS[entry]}`}>
            <p className={styles.verdict}>
              <VerdictTag row={row} />
              <span className="body-4">{rowLabel(row)}</span>
            </p>
            <dl className={`${styles.fields} body-6`}>
              {fields.map(([key, label]) => (
                <div key={key}>
                  <dt>{label}</dt>
                  <dd>
                    <FieldValue field={row[key]} />
                  </dd>
                </div>
              ))}
            </dl>
            <p className={`${styles.evidence} caption-2`}>
              <EvidenceLabel evidence={row.evidence} />
              {detail === "full" &&
                row.evidence.kind === "spec" &&
                row.evidence.sources.map((source) => (
                  <ExternalLink key={source.url} href={source.url}>
                    {source.label}
                  </ExternalLink>
                ))}
            </p>
            {cta && (
              <Link
                href={productHref(row.id)}
                className={cta === "primary" ? `${store.button} button-md` : store.inlineLink}
              >
                Ver el hub con mi {row.model} {row.chip}
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
