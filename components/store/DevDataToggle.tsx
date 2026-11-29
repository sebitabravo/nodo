"use client";

import styles from "./devtoggle.module.css";
import { SCENARIOS, loadScenario, type DataScenario } from "@/lib/fixtures";

// Herramienta de pruebas de interfaz solo en desarrollo: cambia los escenarios del carro y checkout por ?data=.
// Recarga la página porque el carro toma su escenario al montar.
export default function DevDataToggle() {
  // Se monta solo en el cliente (ssr: false), así que window existe.
  const search = window.location.search;
  const current = loadScenario(search)?.id ?? null;
  if (!current && new URLSearchParams(search).get("qa") !== "1") return null;

  function choose(id: DataScenario) {
    const url = new URL(window.location.href);
    url.searchParams.set("data", id);
    window.location.assign(url);
  }

  return (
    <div className={styles.toggle} role="group" aria-label="Datos de prueba (solo desarrollo)">
      {SCENARIOS.map((scenario) => (
        <button
          key={scenario.id}
          type="button"
          className={styles.segment}
          aria-pressed={current === scenario.id}
          onClick={() => choose(scenario.id)}
        >
          {scenario.label}
        </button>
      ))}
    </div>
  );
}
