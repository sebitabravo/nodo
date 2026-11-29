"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PRODUCT, formatCLP } from "@/lib/catalog";
import styles from "./scrollworld.module.css";

interface StopMeta {
  id: string;
  label: string;
  clip: string;
  poster: string;
  focus: number;
}

const STOPS: readonly StopMeta[] = [
  { id: "escritorio", label: "Escritorio", clip: "/video/nodo-1.mp4", poster: "/video/poster-1.webp", focus: 68 },
  { id: "hub", label: "Hub 6 en 1", clip: "/video/nodo-2.mp4", poster: "/video/poster-2.webp", focus: 64 },
  { id: "puertos", label: "Puertos", clip: "/video/nodo-3.mp4", poster: "/video/poster-3.webp", focus: 60 },
  { id: "ecosistema", label: "Ecosistema", clip: "/video/nodo-4.mp4", poster: "/video/poster-4.webp", focus: 62 },
];

type Key = { y: number; v: number };

function piecewise(y: number, keys: Key[]): number {
  if (keys.length === 0) return 0;
  if (y <= keys[0].y) return keys[0].v;
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1];
    const b = keys[i];
    if (y <= b.y) return a.v + (b.v - a.v) * ((y - a.y) / (b.y - a.y || 1));
  }
  return keys[keys.length - 1].v;
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

// Scroll-World nativo sin GSAP ni Lenis:
// - 0 KB de librerías de scroll en el bundle inicial
// - 0 loops idle por frame (solo se ejecuta al scrollear vía passive scroll + rAF coalescido)
// - 0 variables CSS heredadas mutadas en scroll (evita RecalcStyle en todo el subárbol)
export default function ScrollWorld() {
  const worldRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);
  const hintRef = useRef<HTMLParagraphElement>(null);
  const [currentStop, setCurrentStop] = useState(0);

  useEffect(() => {
    const world = worldRef.current;
    const stage = stageRef.current;
    if (!world || !stage) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saveData = Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);

    const stops = [...world.querySelectorAll<HTMLElement>("[data-stop]")];
    const frames = [...stage.querySelectorAll<HTMLElement>("[data-frame]")];
    const clips = [...stage.querySelectorAll<HTMLVideoElement>("[data-clip]")];
    const last = Math.max(1, stops.length - 1);

    const ready = clips.map(() => false);
    let keys: Key[] = [];
    let worldTop = 0;
    let worldEnd = 1;

    const measure = () => {
      const scrollY = window.scrollY;
      const worldRect = world.getBoundingClientRect();
      worldTop = worldRect.top + scrollY;
      worldEnd = Math.max(worldTop + 1, worldRect.bottom + scrollY - window.innerHeight);
      keys = [
        ...stops.map((stop, i) => ({
          y: stop.getBoundingClientRect().top + scrollY,
          v: i,
        })),
        { y: worldEnd, v: stops.length },
      ];
    };

    let cancelled = false;
    let rafId = 0;
    let current = 0;
    let w = 0;
    let active = 0;
    let shown = -1;
    let videoModeActive = false;
    let targetTime = 0;

    const showVideo = () => {
      if (shown !== active) {
        shown = active;
        for (let i = 0; i < clips.length; i++) {
          clips[i].dataset.shown = i === active ? "true" : "false";
        }
      }
      if (!videoModeActive) {
        videoModeActive = true;
        stage.dataset.mode = "video";
      }
    };

    const syncClip = () => {
      const clip = clips[active];
      if (!clip || !ready[active]) {
        if (videoModeActive) {
          videoModeActive = false;
          delete stage.dataset.mode;
        }
        return;
      }
      if (clip.seeking) return;
      // Umbral de 0.04s (~25fps de scrub): evita saturar el decodificador de video en cada pixel.
      if (Math.abs(clip.currentTime - targetTime) > 0.04) {
        clip.currentTime = targetTime;
      } else {
        showVideo();
      }
    };

    const started = clips.map(() => false);
    const loadClip = (i: number) => {
      if (cancelled || reduceMotion || saveData) return;
      if (i < 0 || i >= clips.length || started[i]) return;
      started[i] = true;
      const clip = clips[i];
      const src = clip.dataset.src ?? "";
      if (!src) return;
      clip.preload = "auto";
      clip.src = src;
      clip.load();

      const onLoaded = async () => {
        if (cancelled) return;
        await clip.play().catch(() => {});
        clip.pause();
        ready[i] = true;
        scheduleRender();
      };

      if (clip.readyState >= 2) {
        void onLoaded();
      } else {
        clip.addEventListener("loadeddata", () => void onLoaded(), { once: true });
      }
    };

    const render = () => {
      rafId = 0;
      const y = window.scrollY;
      // Fuera del bloque del Scroll-World no hacemos trabajo de scroll extra.
      if (y > worldEnd + window.innerHeight && current === last) return;

      w = piecewise(y, keys);
      const at = Math.min(w, last);
      const nextStop = Math.min(last, Math.max(0, Math.round(at)));
      if (nextStop !== current) {
        current = nextStop;
        setCurrentStop(nextStop);
      }

      if (fillRef.current) {
        fillRef.current.style.transform = `scaleY(${at / last})`;
      }
      if (hintRef.current) {
        hintRef.current.style.opacity = String(clamp01(1 - w * 4));
      }

      // Cuando el video ya cubre los pósters, evitamos mutar transform/opacity de los 4 frames ocultos.
      if (!videoModeActive) {
        for (let i = 0; i < frames.length; i++) {
          const frame = frames[i];
          frame.style.opacity = String(i === 0 ? 1 : clamp01((w - i + 0.5) / 0.5));
          if (!reduceMotion) {
            frame.style.transform = `scale(${1 + 0.04 * clamp01(w - i)})`;
          }
        }
      }

      if (!clips.length) return;
      active = Math.min(clips.length - 1, Math.max(0, Math.floor(w)));
      if (y > 40) {
        loadClip(active);
        loadClip(active + 1);
        loadClip(active - 1);
      }
      const duration = clips[active]?.duration;
      if (ready[active] && Number.isFinite(duration) && duration > 0) {
        targetTime = Math.min(Math.max(0, (w - active) * duration), Math.max(0, duration - 0.05));
      }
      syncClip();
    };

    const scheduleRender = () => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    const seekHandlers = clips.map((clip, i) => {
      const handler = () => {
        if (i !== active) return;
        showVideo();
        scheduleRender();
      };
      clip.addEventListener("seeked", handler);
      return { clip, handler };
    });

    measure();
    render();

    const onResize = () => {
      measure();
      scheduleRender();
    };

    window.addEventListener("scroll", scheduleRender, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(onResize) : null;
    ro?.observe(world);

    let loadTimer: ReturnType<typeof setTimeout> | null = null;
    if (clips.length > 0 && !reduceMotion && !saveData) {
      loadTimer = setTimeout(() => {
        if (!cancelled) loadClip(0);
      }, 150);
    }

    return () => {
      cancelled = true;
      if (loadTimer) clearTimeout(loadTimer);
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", scheduleRender);
      window.removeEventListener("resize", onResize);
      ro?.disconnect();
      seekHandlers.forEach(({ clip, handler }) => clip.removeEventListener("seeked", handler));
    };
  }, []);

  return (
    <section id="recorrido" ref={worldRef} className={styles.world} aria-label="Recorrido por el escritorio NODO">
      <div ref={stageRef} className={styles.stage}>
        <div aria-hidden="true" className={styles.mediaLayer}>
          {STOPS.map((stop, i) => (
            <div
              key={stop.id}
              data-frame=""
              className={styles.frame}
              style={i === 0 ? undefined : { opacity: 0 }}
            >
              <img
                src={stop.poster}
                alt=""
                className={styles.frameImg}
                style={{ objectPosition: `${stop.focus}% 50%` }}
                loading={i === 0 ? "eager" : "lazy"}
                fetchPriority={i === 0 ? "high" : "low"}
                decoding="async"
              />
            </div>
          ))}
          <div className={styles.clips}>
            {STOPS.map((stop) => (
              <video
                key={stop.id}
                data-clip=""
                data-src={stop.clip}
                style={{ objectPosition: `${stop.focus}% 50%` }}
                muted
                playsInline
                preload="none"
                disablePictureInPicture
                disableRemotePlayback
                tabIndex={-1}
                className={styles.clip}
              />
            ))}
          </div>
        </div>

        <div aria-hidden="true" className={styles.veilTop} />
        <div aria-hidden="true" className={styles.veilMain} />
        <div aria-hidden="true" className={styles.veilBottom} />

        <nav aria-label="Paradas del recorrido" className={styles.rail}>
          <ol className={styles.railList}>
            <span aria-hidden="true" className={styles.railTrack}>
              <span ref={fillRef} className={styles.railFill} />
            </span>
            {STOPS.map((stop, i) => (
              <li key={stop.id}>
                <a
                  href={`#${stop.id}`}
                  aria-current={currentStop === i ? "true" : "false"}
                  className={styles.railLink}
                >
                  <span className={styles.railLabel}>{stop.label}</span>
                  <span className={styles.railDotWrap}>
                    <span className={styles.railDot} />
                  </span>
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <p ref={hintRef} aria-hidden="true" className={styles.scrollHint}>
          Desliza para recorrer NODO
          <span className={styles.hintLine} />
        </p>
      </div>

      <div className={styles.stops}>
        <article
          id={STOPS[0].id}
          data-stop=""
          data-focus={STOPS[0].focus}
          data-current={currentStop === 0 ? "true" : "false"}
          className={styles.stop}
        >
          <div className={styles.stopBody}>
            <p className={styles.stopIndex}>
              <span>01 / 04</span>
              <span aria-hidden="true" className={styles.indexDot} />
              <span>{STOPS[0].label}</span>
            </p>
            <p className={styles.eyebrow}>NODO · Accesorios para Mac en Chile</p>
            <h1 className={styles.heroHeadline}>Conecta tu escritorio al Mac</h1>
            <p className={`${styles.stopCopy} body-3`}>
              El hub {PRODUCT.brand} {PRODUCT.model} con compatibilidad revisada modelo por modelo, precio único con IVA
              y pago con Flow.
            </p>
            <div className={styles.stopActions}>
              <Link href={PRODUCT.path} className={`${styles.primaryCta} button-md`}>
                Ver el hub · {formatCLP(PRODUCT.price)}
              </Link>
              <a href="#hero" className={`${styles.ghostCta} button-md`}>
                ¿Funciona con mi Mac?
              </a>
            </div>
            <ul className={styles.pillRow} aria-label="Especificaciones principales">
              <li className={styles.pill}>HDMI 4K 60 Hz</li>
              <li className={styles.pill}>Ethernet 1 Gbps</li>
              <li className={styles.pill}>Carga PD 100 W</li>
            </ul>
          </div>
        </article>

        <article
          id={STOPS[1].id}
          data-stop=""
          data-focus={STOPS[1].focus}
          data-current={currentStop === 1 ? "true" : "false"}
          className={styles.stop}
        >
          <div className={styles.stopBody}>
            <p className={styles.stopIndex}>
              <span>02 / 04</span>
              <span aria-hidden="true" className={styles.indexDot} />
              <span>{STOPS[1].label}</span>
            </p>
            <p className={styles.eyebrow}>
              {PRODUCT.brand} {PRODUCT.model}
            </p>
            <h2 className={styles.stopHeadline}>Un cable USB-C. Seis puertos reales.</h2>
            <p className={`${styles.stopCopy} body-3`}>
              Carcasa de aluminio anodizado y cable trenzado de 18 cm. Conectas tu pantalla externa, red cableada y
              accesorios USB desde un solo puerto de tu MacBook.
            </p>
            <div className={styles.stopActions}>
              <Link href={`${PRODUCT.path}#ports-title`} className={`${styles.ghostCta} button-md`}>
                Revisar cada puerto y su límite
              </Link>
            </div>
          </div>
        </article>

        <article
          id={STOPS[2].id}
          data-stop=""
          data-focus={STOPS[2].focus}
          data-current={currentStop === 2 ? "true" : "false"}
          className={styles.stop}
        >
          <div className={styles.stopBody}>
            <p className={styles.stopIndex}>
              <span>03 / 04</span>
              <span aria-hidden="true" className={styles.indexDot} />
              <span>{STOPS[2].label}</span>
            </p>
            <p className={styles.eyebrow}>Cifras declaradas por TP-Link</p>
            <h2 className={styles.stopHeadline}>Video 4K, red estable y carga simultánea</h2>
            <p className={`${styles.stopCopy} body-3`}>
              Cada límite aparece documentado con su fuente de Apple y TP-Link antes de comprar: un monitor externo por
              HDMI y sin drivers en macOS.
            </p>
            <ul className={styles.specTiles} aria-label="Cifras clave del hub">
              <li className={styles.specTile}>
                <span className={styles.specVal}>4K 60 Hz</span>
                <span className={styles.specDesc}>Un monitor por HDMI</span>
              </li>
              <li className={styles.specTile}>
                <span className={styles.specVal}>1 Gbps</span>
                <span className={styles.specDesc}>Ethernet RJ45 sin driver</span>
              </li>
              <li className={styles.specTile}>
                <span className={styles.specVal}>100 W</span>
                <span className={styles.specDesc}>Entrada USB-C PD</span>
              </li>
            </ul>
          </div>
        </article>

        <article
          id={STOPS[3].id}
          data-stop=""
          data-focus={STOPS[3].focus}
          data-current={currentStop === 3 ? "true" : "false"}
          className={styles.stop}
        >
          <div className={styles.stopBody}>
            <p className={styles.stopIndex}>
              <span>04 / 04</span>
              <span aria-hidden="true" className={styles.indexDot} />
              <span>{STOPS[3].label}</span>
            </p>
            <p className={styles.eyebrow}>Ecosistema NODO</p>
            <h2 className={styles.stopHeadline}>Todo encaja sobre tu escritorio</h2>
            <p className={`${styles.stopCopy} body-3`}>
              Suma el soporte de aluminio y el cable HDMI trenzado de 2 m según lo que realmente necesitas. Garantía
              legal de 6 meses y 10 días de retracto.
            </p>
            <div className={styles.stopActions}>
              <Link href="/productos" className={`${styles.primaryCta} button-md`}>
                Explorar catálogo
              </Link>
              <Link href="/compatibilidad" className={`${styles.ghostCta} button-md`}>
                Configurar mi Mac
              </Link>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}
