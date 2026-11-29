"use client";

import type { CSSProperties } from "react";
import styles from "./home.module.css";
import store from "../store/store.module.css";
import { TestLabel } from "../store/ui";
import { useOnceInView } from "./useOnceInView";
import { SPEC_FIGURES } from "@/lib/catalog";

// Momento "counter-rolls": cada dígito da una vuelta y se detiene en la cifra real, visible antes y después.
function RollingNumber({ value }: { value: string }) {
  const digits = value.split("");
  return (
    <span className={styles.roll} aria-hidden="true">
      {digits.map((d, i) => (
        <span key={i} className={styles.rollDigit} style={{ "--d": d, "--i": digits.length - i } as CSSProperties}>
          <span className={styles.rollStrip}>
            {Array.from({ length: 20 }, (_, n) => (
              <span key={n}>{n % 10}</span>
            ))}
          </span>
        </span>
      ))}
    </span>
  );
}

export default function SpecFigures() {
  const ref = useOnceInView<HTMLDListElement>("0px 0px -15% 0px");
  return (
    <dl ref={ref} className={styles.figures}>
      {SPEC_FIGURES.map((f) => (
        <div key={f.label} className={styles.figure}>
          <dt className={`${store.muted} body-6`}>{f.label}</dt>
          <dd className={styles.figureValue}>
            <span className={store.srOnly}>
              {f.prefix}
              {f.value} {f.unit}
            </span>
            <span aria-hidden="true">{f.prefix}</span>
            <RollingNumber value={f.value} />
            <span className={`${styles.figureUnit} ${store.muted}`} aria-hidden="true">
              {f.unit}
            </span>
          </dd>
          <dd>
            <TestLabel state="spec" />
          </dd>
        </div>
      ))}
    </dl>
  );
}
