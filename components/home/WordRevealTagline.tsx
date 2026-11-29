"use client";

import { useEffect, useRef } from "react";
import store from "../store/store.module.css";
import styles from "./scrollworld.module.css";

const WORDS = "Tecnología que encaja contigo. Compatibilidad revisada modelo por modelo antes de pagar.".split(" ");

// Revelado progresivo de texto sin setState en scroll:
// IntersectionObserver solo activa el listener pasivo mientras la banda es visible y muta data-lit por ref.
export default function WordRevealTagline() {
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const spans = [...el.querySelectorAll<HTMLSpanElement>("[data-word]")];
    let lastLit = -1;
    let rafId = 0;
    let inView = false;

    const update = () => {
      rafId = 0;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const start = vh * 0.85;
      const end = vh * 0.45 - rect.height;
      const raw = (start - rect.top) / Math.max(1, start - end);
      const progress = Math.max(0, Math.min(1, raw));
      const lit = Math.round(progress * spans.length);
      if (lit === lastLit) return;
      lastLit = lit;
      for (let i = 0; i < spans.length; i++) {
        spans[i].dataset.lit = i < lit ? "true" : "false";
      }
    };

    const schedule = () => {
      if (!inView || rafId !== 0) return;
      rafId = window.requestAnimationFrame(update);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        inView = entries.some((entry) => entry.isIntersecting);
        if (inView) update();
      },
      { rootMargin: "120px 0px" },
    );
    observer.observe(el);
    window.addEventListener("scroll", schedule, { passive: true });
    update();

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <section className={styles.taglineBand} aria-label="Promesa NODO">
      <div className={store.wrap}>
        <p ref={ref} className={styles.taglineText}>
          {WORDS.map((word, index) => (
            <span key={`${word}-${index}`}>
              <span data-word="" className={styles.word} data-lit="true">
                {word}
              </span>
              {index < WORDS.length - 1 ? " " : ""}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}
