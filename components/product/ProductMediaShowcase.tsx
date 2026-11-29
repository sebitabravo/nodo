"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { TestLabel } from "@/components/store/ui";
import type { CameraTargetId, ShowcaseProductId } from "./Product3DCanvas";
import styles from "./product.module.css";
import store from "../store/store.module.css";

const Product3DCanvas = dynamic(() => import("./Product3DCanvas"), {
  ssr: false,
  loading: () => (
    <div className={styles.stageLoading} aria-busy="true">
      <p className="caption-2">Cargando visor 3D interactivo…</p>
    </div>
  ),
});

interface DetailHotspot {
  id: CameraTargetId;
  label: string;
  spec: string;
  limit: string;
}

interface ProductShowcaseConfig {
  subtitle: string;
  orbitVideo: string;
  orbitPoster: string;
  orbitNote: string;
  deskVideo?: { src: string; poster: string; note: string };
  presets: readonly { id: CameraTargetId; label: string }[];
  hotspots: readonly DetailHotspot[];
}

const SHOWCASE_CONFIG: Record<ShowcaseProductId, ProductShowcaseConfig> = {
  "tp-link-uh6120c": {
    subtitle: "Geometría fiel al TP-Link UH6120C: 118,2 × 43 × 14,3 mm · aluminio anodizado · cable trenzado de 18 cm.",
    orbitVideo: "/video/prod-uh6120c.mp4",
    orbitPoster: "/images/products/uh6120c-1.webp",
    orbitNote: "Recorrido en estudio entre las vistas oficiales del TP-Link UH6120C (puertos HDMI/USB-C, bloque Ethernet RJ45 y 2× USB-A 3.0).",
    deskVideo: {
      src: "/video/nodo-2.mp4",
      poster: "/video/poster-2.webp",
      note: "Vista referencial de conexión en escritorio. El video de banco de prueba físico en Mac real se publicará al recibir la primera unidad.",
    },
    presets: [
      { id: "iso", label: "Vista 3/4" },
      { id: "hdmi", label: "Lado HDMI / USB-C" },
      { id: "usba", label: "Lado 2× USB-A" },
      { id: "eth", label: "Extremo Ethernet" },
      { id: "top", label: "Superior" },
    ],
    hotspots: [
      { id: "hdmi", label: "HDMI", spec: "Hasta 4K a 60 Hz en un monitor externo", limit: "No admite dos monitores desde el mismo hub." },
      { id: "pd", label: "USB-C PD", spec: "Entrada de carga hasta 100 W (ícono de rayo)", limit: "Solo alimentación; no transfiere datos ni video." },
      { id: "usbc", label: "USB-C datos", spec: "Transferencia USB 3.0 hasta 5 Gbps", limit: "Solo datos; no entrega video ni carga el Mac." },
      { id: "usba", label: "2× USB-A", spec: "Dos puertos USB 3.0 azules hasta 5 Gbps (lado opuesto)", limit: "Velocidad compartida con los periféricos conectados." },
      { id: "eth", label: "Ethernet RJ45", spec: "Red cableada Gigabit hasta 1 Gbps en el extremo trasero", limit: "Plug & play en macOS sin instalar drivers." },
    ],
  },
  "soporte-aluminio": {
    subtitle: "Estructura abierta de aluminio anodizado CNC con apoyo antideslizante para MacBook de 13 a 16 pulgadas.",
    orbitVideo: "/video/prod-soporte.mp4",
    orbitPoster: "/images/products/soporte-aluminio-1.webp",
    orbitNote: "Recorrido 360° en estudio mostrando el aluminio anodizado, las almohadillas de silicona y el espacio libre inferior.",
    presets: [
      { id: "iso", label: "Vista 3/4" },
      { id: "side", label: "Perfil lateral" },
      { id: "under", label: "Espacio inferior" },
      { id: "top", label: "Superior" },
    ],
    hotspots: [
      { id: "side", label: "Ángulo ergonómico", spec: "Eleva la pantalla del MacBook a altura cómoda de lectura", limit: "Fijo de una pieza, sin bisagras que cedan con el uso." },
      { id: "under", label: "Base abierta", spec: "Deja el espacio inferior libre para ubicar el hub y ordenar cables", limit: "Compatible con notebooks de 13 a 16 pulgadas." },
      { id: "top", label: "Silicona antideslizante", spec: "Bandas de silicona gris en brazos y ganchos delanteros", limit: "Protege el chasis de aluminio del MacBook contra rayas." },
    ],
  },
  "cable-hdmi": {
    subtitle: "Largo de 2 m con malla trenzada de nylon gris carbón, carcasas de aluminio y conectores HDMI chapados en oro.",
    orbitVideo: "/video/prod-cable.mp4",
    orbitPoster: "/images/products/cable-hdmi-1.webp",
    orbitNote: "Vista de estudio desde la bobina trenzada hasta el detalle macro de los conectores HDMI chapados en oro.",
    presets: [
      { id: "iso", label: "Vista 3/4" },
      { id: "macro", label: "Conectores" },
      { id: "pins", label: "Pines dorados" },
      { id: "top", label: "Superior" },
    ],
    hotspots: [
      { id: "macro", label: "Carcasa aluminio", spec: "Cubierta rígida de aluminio anodizado con alivio de tensión", limit: "Complemento directo para el puerto HDMI del TP-Link UH6120C." },
      { id: "pins", label: "Conector dorado", spec: "Punta HDMI macho chapada en oro resistente a la corrosión", limit: "Señal estable hasta 4K a 60 Hz en 2 metros." },
      { id: "top", label: "Malla trenzada 2 m", spec: "Cubierta flexible de nylon trenzado de 2 metros", limit: "Evita dobleces bruscos en el ruteo detrás del escritorio." },
    ],
  },
};

export default function ProductMediaShowcase({
  productId = "tp-link-uh6120c",
}: {
  productId?: ShowcaseProductId;
}) {
  const config = SHOWCASE_CONFIG[productId];
  const hostRef = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);
  const [tab, setTab] = useState<"3d" | "orbit" | "desk">("3d");
  const [cameraTarget, setCameraTarget] = useState<CameraTargetId>("iso");
  const [selectedHotspot, setSelectedHotspot] = useState<CameraTargetId>(config.hotspots[0].id);
  const [autoRotate, setAutoRotate] = useState(false);

  useEffect(() => {
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: "320px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const activeHotspot = config.hotspots.find((h) => h.id === selectedHotspot) ?? config.hotspots[0];

  return (
    <section ref={hostRef} className={styles.mediaModule} aria-labelledby="media-module-title">
      <div className={styles.mediaHeader}>
        <div>
          <h2 id="media-module-title" className="body-4">
            Visor 3D interactivo y video de estudio
          </h2>
          <p className={`${store.muted} caption-2`}>{config.subtitle}</p>
        </div>
        <div role="tablist" aria-label="Tipo de vista del producto" className={styles.mediaTabs}>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "3d"}
            className={styles.mediaTab}
            onClick={() => setTab("3d")}
          >
            Vista 3D
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "orbit"}
            className={styles.mediaTab}
            onClick={() => setTab("orbit")}
          >
            Video 360°
          </button>
          {config.deskVideo && (
            <button
              type="button"
              role="tab"
              aria-selected={tab === "desk"}
              className={styles.mediaTab}
              onClick={() => setTab("desk")}
            >
              En escritorio
            </button>
          )}
        </div>
      </div>

      {tab === "3d" ? (
        <div className={styles.viewerWrap}>
          <div
            className={styles.stage3d}
            role="application"
            aria-label="Visor 3D interactivo del producto. Arrastra para rotar 360 grados o haz zoom."
          >
            {inView ? (
              <Product3DCanvas productId={productId} cameraTarget={cameraTarget} autoRotate={autoRotate} />
            ) : (
              <div className={styles.stageLoading}>
                <p className="caption-2">Preparando visor 3D…</p>
              </div>
            )}
            <p className={styles.stageHint}>Arrastra 360° · zoom</p>
            <button
              type="button"
              className={styles.rotateToggle}
              aria-pressed={autoRotate}
              onClick={() => setAutoRotate((v) => !v)}
            >
              {autoRotate ? "Pausar giro" : "Girar 360°"}
            </button>
          </div>

          <div className={styles.viewerControls}>
            <div className={styles.presetRow} role="group" aria-label="Ángulos de cámara">
              {config.presets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={styles.presetBtn}
                  data-active={cameraTarget === preset.id ? "" : undefined}
                  onClick={() => {
                    setAutoRotate(false);
                    setCameraTarget(preset.id);
                    if (config.hotspots.some((h) => h.id === preset.id)) {
                      setSelectedHotspot(preset.id);
                    }
                  }}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className={styles.portChipRow} role="group" aria-label="Inspeccionar detalle">
              {config.hotspots.map((spot) => (
                <button
                  key={spot.id}
                  type="button"
                  className={styles.portChip}
                  aria-pressed={selectedHotspot === spot.id}
                  onClick={() => {
                    setAutoRotate(false);
                    setSelectedHotspot(spot.id);
                    setCameraTarget(spot.id);
                  }}
                >
                  {spot.label}
                </button>
              ))}
            </div>

            <div className={styles.portReadout} aria-live="polite">
              <div className={styles.portReadoutHead}>
                <strong className="body-4">{activeHotspot.label}</strong>
                <TestLabel state="spec" />
              </div>
              <p className="body-6">{activeHotspot.spec}</p>
              <p className={`${store.muted} caption-2`}>{activeHotspot.limit}</p>
            </div>
          </div>
        </div>
      ) : tab === "orbit" ? (
        <div className={styles.videoWrap}>
          <video
            key={config.orbitVideo}
            className={styles.productVideo}
            src={config.orbitVideo}
            poster={config.orbitPoster}
            controls
            loop
            muted
            playsInline
            preload="metadata"
          />
          <p className={`${store.muted} caption-2`}>{config.orbitNote}</p>
        </div>
      ) : config.deskVideo ? (
        <div className={styles.videoWrap}>
          <video
            key={config.deskVideo.src}
            className={styles.productVideo}
            src={config.deskVideo.src}
            poster={config.deskVideo.poster}
            controls
            loop
            muted
            playsInline
            preload="metadata"
          />
          <p className={`${store.muted} caption-2`}>{config.deskVideo.note}</p>
        </div>
      ) : null}
    </section>
  );
}
