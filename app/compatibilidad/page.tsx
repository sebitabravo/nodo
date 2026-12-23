import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import styles from "./compat.module.css";
import store from "@/components/store/store.module.css";
import { EvidenceLabel, FIELD_LABELS, FieldValue, VerdictTag } from "@/components/store/compat-ui";
import MacPicker from "@/components/store/MacPicker";
import SetupConfigurator from "@/components/store/SetupConfigurator";
import { ExternalLink } from "@/components/store/ui";
import { PRODUCT, SOURCES, productHref } from "@/lib/catalog";
import { groupByFamily } from "@/lib/compat";
import { COMPAT_ROWS } from "@/lib/compat-data";

export const metadata: Metadata = {
  title: "¿Funciona con mi Mac?",
  description: `Compatibilidad del ${PRODUCT.title} con cada modelo y chip de Mac, con la fuente y la fecha de cada dato.`,
};

export default function CompatPage() {
  const groups = groupByFamily(COMPAT_ROWS);

  return (
    <main id="contenido" className={store.wrap}>
      <nav aria-label="Ruta" className={`${store.crumbs} caption-2`}>
        <Link href="/">Inicio</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Compatibilidad</span>
      </nav>

      <section className={styles.intro} aria-labelledby="compat-title">
        <div>
          <h1 id="compat-title" className="heading-2">
            ¿Funciona con mi Mac?
          </h1>
          <p className={`${styles.lead} body-3`}>
            Elige el modelo y el chip de tu Mac para comprobar qué puertos, video y carga admite el {PRODUCT.title}.
          </p>
          <MacPicker id="compat-mac" detail="full" cta="primary" />
        </div>
        <Image
          className={styles.desk}
          src="/compatibilidad.webp"
          width={1200}
          height={350}
          sizes="(max-width: 820px) 100vw, (max-width: 1440px) 50vw, 720px"
          alt=""
        />
      </section>

      <SetupConfigurator />

      <section className={store.section} aria-labelledby="table-title">
        <h2 id="table-title" className="heading-4">
          Todos los modelos
        </h2>
        <p className={`${store.sectionLead} body-6`}>
          {COMPAT_ROWS.length} combinaciones de modelo y chip. Ninguna está probada por nosotros todavía: cada fila dice
          según qué ficha, y cuándo la consultamos.
        </p>

        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <caption className={store.srOnly}>Compatibilidad del hub por modelo y chip de Mac</caption>
            <thead>
              <tr>
                <th scope="col">Modelo</th>
                <th scope="col">Chip</th>
                {FIELD_LABELS.map(([key, label]) => (
                  <th key={key} scope="col">
                    {label}
                  </th>
                ))}
                <th scope="col">Fuente y fecha</th>
                <th scope="col">Veredicto</th>
              </tr>
            </thead>
            {groups.map(({ family, rows }) => (
              <tbody key={family}>
                <tr className={styles.familyRow}>
                  <th scope="rowgroup" colSpan={FIELD_LABELS.length + 4} className="heading-6">
                    {family}
                  </th>
                </tr>
                {rows.map((row) => (
                    <tr key={row.id}>
                      <th scope="row" data-label="Modelo">
                        {row.model}
                      </th>
                      <td data-label="Chip" className={styles.chip}>
                        {row.chip}
                      </td>
                      {FIELD_LABELS.map(([key, label]) => (
                        <td key={key} data-label={label}>
                          <FieldValue field={row[key]} />
                        </td>
                      ))}
                      <td data-label="Fuente y fecha">
                        <span className={styles.evidence}>
                          <EvidenceLabel evidence={row.evidence} />
                          {row.evidence.kind === "spec" && (
                            <ExternalLink href={row.evidence.sources[0].url}>Ficha de Apple</ExternalLink>
                          )}
                        </span>
                      </td>
                      <td data-label="Veredicto">
                        <span className={styles.verdict}>
                          <VerdictTag row={row} />
                          <Link className={store.inlineLink} href={productHref(row.id)}>
                            Ver el hub con este Mac
                          </Link>
                        </span>
                      </td>
                    </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>

        <ol className={`${styles.notes} caption-2`}>
          <li>
            Salida de video, Ethernet y la entrada de carga de 100 W son máximos declarados por TP-Link, sin probar en Mac
            todavía. TP-Link no publica cuánta potencia llega al Mac.{" "}
            <ExternalLink href={SOURCES.datasheet.url}>{SOURCES.datasheet.label}</ExternalLink>
          </li>
          <li>Monitores y cargador incluido: ficha técnica de Apple de cada modelo, enlazada en su fila.</li>
          <li>
            «Funciona con límites» marca una condición real: carga más lenta o un segundo monitor que solo funciona con la
            tapa cerrada.
          </li>
          <li>Cuando probemos el hub en un Mac real, esa fila dirá «Probado por nosotros» con la fecha de la prueba.</li>
        </ol>
      </section>
    </main>
  );
}
