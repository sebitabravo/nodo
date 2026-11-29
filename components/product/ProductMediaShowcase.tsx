"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { TestLabel } from "@/components/store/ui";
import type { CameraTargetId } from "./Hub3DCanvas";
import styles from "./product.module.css";
import store from "../store/store.module.css";

const Hub3DCanvas = dynamic(() => import("./Hub3DCanvas"), {
  ssr: false,
  loading: () => (
    <div className={styles.stageLoading} aria-busy="true">
      <p className="caption-2">Cargando visor 3D del TP-Link UH6120C…</p>
    </div>
  ),
});

interface PortHotspot {
  id: Exclude<CameraTargetId, "iso" | "top">;
  label: string;
  spec: string;
  limit: string;
}

const HOTSPOTS: readonly PortHotspot[] = [
  {
    id: "hdmi",
    label: "HDMI",
    spec: "Hasta 4K a 60 Hz en un monitor externo",
    limit: "No admite dos monitores desde el mismo hub.",
  },
  {
    id: "pd",
    label: "USB-C PD",
    spec: "Entrada de carga hasta 100 W (ícono de rayo)",
    limit: "Solo alimentación; no transfiere datos ni video.",
  },
  {
    id: "usbc",
    label: "USB-C datos",
    spec: "Transferencia USB 3.0 hasta 5 Gbps",
    limit: "Solo datos; no entrega video ni carga el Mac.",
  },
  {
    id: "usba",
    label: "2× USB-A",
    spec: "Dos puertos USB 3.0 azules hasta 5 Gbps (lado opuesto)",
    limit: "Velocidad compartida con los periféricos conectados.",
  },
  {
    id: "eth",
    label: "Ethernet RJ45",
    spec: "Red cableada Gigabit hasta 1 Gbps en el extremo trasero",
    limit: "Plug & play en macOS sin instalar drivers.",
  },
];

const VIEW_PRESETS: readonly { id: CameraTargetId; label: string }[] = [
  { id: "iso", label: "Vista 3/4" },
  { id: "hdmi", label: "Lado HDMI / USB-C" },
  { id: "usba", label: "Lado 2× USB-A" },
  { id: "eth", label: "Extremo Ethernet" },
  { id: "top", label: "Superior" },
];

export default function ProductMediaShowcase() {
  const hostRef = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);
  const [tab, setTab] = useState<"3d" | "video">("3d");
  const [cameraTarget, setCameraTarget] = useState<CameraTargetId>("iso");
  const [selectedPort, setSelectedPort] = useState<PortHotspot["id"]>("hdmi");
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

  const activePort = HOTSPOTS.find((p) => p.id === selectedPort) ?? HOTSPOTS[0];

  return (
    <section ref={hostRef} className={styles.mediaModule} aria-labelledby="media-module-title">
      <div className={styles.mediaHeader}>
        <div>
          <h2 id="media-module-title" className="body-4">
            Visor 3D interactivo y vista en escritorio
          </h2>
          <p className={`${store.muted} caption-2`}>
            Geometría fiel al TP-Link UH6120C: 118,2 × 43 × 14,3 mm · aluminio anodizado · cable trenzado de 18 cm.
          </p>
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
            aria-selected={tab === "video"}
            className={styles.mediaTab}
            onClick={() => setTab("video")}
          >
            Video escritorio
          </button>
        </div>
      </div>

      {tab === "3d" ? (
        <div className={styles.viewerWrap}>
          <div
            className={styles.stage3d}
            role="application"
            aria-label="Visor 3D interactivo del hub TP-Link UH6120C. Arrastra para rotar 360 grados o haz zoom."
          >
            {inView ? (
              <Hub3DCanvas cameraTarget={cameraTarget} autoRotate={autoRotate} />
            ) : (
              <div className={styles.stageLoading}>
                <p className="caption-2">Preparando visor 3D…</p>
              </div>
            )}
            <p className={styles.stageHint}>Arrastra para rotar 360° · pellizca o rueda para zoom</p>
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
              {VIEW_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={styles.presetBtn}
                  data-active={cameraTarget === preset.id ? "" : undefined}
                  onClick={() => {
                    setAutoRotate(false);
                    setCameraTarget(preset.id);
                    if (preset.id === "hdmi" || preset.id === "usba" || preset.id === "eth") {
                      setSelectedPort(preset.id);
                    }
                  }}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className={styles.portChipRow} role="group" aria-label="Inspeccionar puerto">
              {HOTSPOTS.map((port) => (
                <button
                  key={port.id}
                  type="button"
                  className={styles.portChip}
                  aria-pressed={selectedPort === port.id}
                  onClick={() => {
                    setAutoRotate(false);
                    setSelectedPort(port.id);
                    setCameraTarget(port.id);
                  }}
                >
                  {port.label}
                </button>
              ))}
            </div>

            <div className={styles.portReadout} aria-live="polite">
              <div className={styles.portReadoutHead}>
                <strong className="body-4">{activePort.label}</strong>
                <TestLabel state="spec" />
              </div>
              <p className="body-6">{activePort.spec}</p>
              <p className={`${store.muted} caption-2`}>{activePort.limit}</p>
            </div>
          </div>
        </div>
      ) : (
        <div className={styles.videoWrap}>
          <video
            className={styles.productVideo}
            src="/video/nodo-2.mp4"
            poster="/video/poster-2.webp"
            controls
            muted
            playsInline
            preload="none"
          />
          <p className={`${store.muted} caption-2`}>
            Vista referencial de conexión en escritorio. El video de banco de prueba físico con monitor 4K, Ethernet y carga simultánea se publicará al recibir la primera unidad real.
          </p>
        </div>
      )}
    </section>
  );
}
