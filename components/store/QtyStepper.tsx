"use client";

import { useState } from "react";
import styles from "./cart.module.css";
import store from "./store.module.css";
import { MAX_QTY, clampQty } from "@/lib/cart";

function StepIcon({ plus }: { plus?: boolean }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={store.icon}>
      <path d={plus ? "M3.5 8h9M8 3.5v9" : "M3.5 8h9"} />
    </svg>
  );
}

// Cantidad con botones y campo editable. El campo acepta lo que se escribe y se corrige al salir de él.
export default function QtyStepper({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (qty: number) => void;
}) {
  // null = no se está editando: el campo muestra el valor del carro.
  const [draft, setDraft] = useState<string | null>(null);

  const commit = () => {
    if (draft === null) return;
    const next = clampQty(Number(draft));
    setDraft(null);
    if (next !== value) onChange(next);
  };

  return (
    <div className={styles.stepper} role="group" aria-label={`Cantidad de ${label}`}>
      <button
        type="button"
        className={styles.stepButton}
        aria-label="Quitar una unidad"
        disabled={value <= 1}
        onClick={() => onChange(value - 1)}
      >
        <StepIcon />
      </button>
      <input
        className={styles.stepInput}
        type="text"
        inputMode="numeric"
        aria-label="Unidades"
        value={draft ?? String(value)}
        maxLength={2}
        onChange={(e) => setDraft(e.target.value.replace(/\D/g, ""))}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") commit();
        }}
      />
      <button
        type="button"
        className={styles.stepButton}
        aria-label="Agregar una unidad"
        disabled={value >= MAX_QTY}
        onClick={() => onChange(value + 1)}
      >
        <StepIcon plus />
      </button>
    </div>
  );
}
