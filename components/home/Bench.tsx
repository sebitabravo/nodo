import Link from "next/link";
import styles from "./home.module.css";
import store from "../store/store.module.css";
import { PendingTag, SourceNote, TestLabel } from "../store/ui";
import SpecFigures from "./SpecFigures";
import { PHOTOS } from "@/lib/catalog";
import { groupByFamily, summarize } from "@/lib/compat";
import { COMPAT_ROWS } from "@/lib/compat-data";

export default function Bench() {
  return (
    <section id="prueba" data-band="dark" className={styles.bench} aria-labelledby="prueba-title">
      <div className={store.wrap}>
        <h2 id="prueba-title" className="heading-2">
          La prueba, con fuente por dato
        </h2>
        <p className={`${store.sectionLead} body-3`}>
          Nada se marca como compatible sin una fuente o una prueba en un Mac real. Hoy la planilla viene de las fichas de
          TP-Link y Apple; la prueba propia todavía no se graba.
        </p>

        <div className={styles.benchGrid}>
          <div className={styles.videoSlot} data-band="paper">
            <img className={store.photo} src={PHOTOS.ports.src} alt="" referrerPolicy="no-referrer" loading="lazy" />
            <div className={styles.videoBody}>
              <PendingTag />
              <p className={`${styles.videoTitle} heading-6`}>Video de la prueba en un Mac real</p>
              <p className={`${store.muted} body-6`}>
                Con la primera unidad: monitor, red, transferencia USB y carga, todos conectados a la vez.
              </p>
            </div>
          </div>

          <div>
            <SpecFigures />
            <p className={`${styles.benchSource} ${store.muted} body-6`}>
              Cifras máximas declaradas por el fabricante. <SourceNote source="datasheet" />
            </p>

            <h3 className="heading-6">Modelos revisados, por familia</h3>
            <ul className={styles.benchList}>
              {groupByFamily(COMPAT_ROWS).map(({ family, rows }) => {
                const { total, limits } = summarize(rows);
                return (
                  <li key={family} className="body-5">
                    <span>
                      {family}{" "}
                      <span className={store.muted}>
                        {total} modelos{limits > 0 && `, ${limits} con límites`}
                      </span>
                    </span>
                    <TestLabel state={limits > 0 ? "limit" : "spec"} />
                  </li>
                );
              })}
            </ul>
            <Link className={store.inlineLink} href="/compatibilidad">
              Ver la tabla completa con sus fuentes
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
