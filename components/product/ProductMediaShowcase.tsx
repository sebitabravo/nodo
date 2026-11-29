"use client";

import { useRef, useState, type PointerEvent } from "react";
import { TestLabel } from "@/components/store/ui";
import styles from "./product.module.css";
import store from "../store/store.module.css";

interface PortHotspot {
  id: string;
  label: string;
  side: "front" | "end";
  spec: string;
  limit: string;
  preset: { rx: number; ry: number };
}

const HOTSPOTS: readonly PortHotspot[] = [
  {
    id: "hdmi",
    label: "HDMI",
    side: "front",
    spec: "Hasta 4K a 60 Hz en un monitor externo",
    limit: "No admite dos monitores desde el mismo hub.",
    preset: { rx: -14, ry: -12 },
  },
  {
    id: "pd",
    label: "USB-C PD",
    side: "front",
    spec: "Entrada de carga hasta 100 W",
    limit: "Solo alimentación; no transfiere datos ni video.",
    preset: { rx: -14, ry: -4 },
  },
  {
    id: "usbc",
    label: "USB-C datos",
    side: "front",
    spec: "Transferencia hasta 5 Gbps",
    limit: "Solo datos; no entrega video ni carga el Mac.",
    preset: { rx: -14, ry: 6 },
  },
  {
    id: "usba",
    label: "2× USB-A",
    side: "front",
    spec: "Dos puertos USB-A hasta 5 Gbps",
    limit: "Velocidad compartida con los periféricos conectados.",
    preset: { rx: -14, ry: 18 },
  },
  {
    id: "eth",
    label: "Ethernet RJ45",
    side: "end",
    spec: "Red cableada Gigabit hasta 1 Gbps",
    limit: "Plug & play en macOS sin instalar drivers.",
    preset: { rx: -18, ry: -68 },
  },
];

const VIEW_PRESETS = [
  { id: "iso", label: "3/4", rx: -22, ry: -28 },
  { id: "front", label: "Puertos", rx: -8, ry: 0 },
  { id: "end", label: "Ethernet", rx: -16, ry: -72 },
  { id: "top", label: "Superior", rx: -66, ry: -10 },
] as const;

export default function ProductMediaShowcase() {
  const [tab, setTab] = useState<"3d" | "video">("3d");
  const [rotation, setRotation] = useState({ rx: -22, ry: -28 });
  const [selectedPort, setSelectedPort] = useState<string>("hdmi");
  const dragRef = useRef<{ active: boolean; x: number; y: number; rx: number; ry: number }>({
    active: false,
    x: 0,
    y: 0,
    rx: -22,
    ry: -28,
  });

  const activePort = HOTSPOTS.find((p) => p.id === selectedPort) ?? HOTSPOTS[0];

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      active: true,
      x: event.clientX,
      y: event.clientY,
      rx: rotation.rx,
      ry: rotation.ry,
    };
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!dragRef.current.active) return;
    const dx = event.clientX - dragRef.current.x;
    const dy = event.clientY - dragRef.current.y;
    const nextRx = Math.max(-75, Math.min(18, dragRef.current.rx - dy * 0.45));
    const nextRy = Math.max(-110, Math.min(110, dragRef.current.ry + dx * 0.6));
    setRotation({ rx: Math.round(nextRx), ry: Math.round(nextRy) });
  }

  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Ignora si el puntero ya se liberó.
    }
  }

  return (
    <section className={styles.mediaModule} aria-labelledby="media-module-title">
      <div className={styles.mediaHeader}>
        <div>
          <h2 id="media-module-title" className="body-4">
            Inspección 3D y vista en escritorio
          </h2>
          <p className={`${store.muted} caption-2`}>
            Escala real del datasheet TP-Link: 118,2 × 43 × 14,3 mm · cable de 18 cm.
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
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            role="application"
            aria-label="Visor 3D interactivo del hub TP-Link UH6120C. Arrastra para rotar o usa los ángulos predefinidos."
          >
            <div
              className={styles.hubModel}
              style={{ transform: `rotateX(${rotation.rx}deg) rotateY(${rotation.ry}deg)` }}
            >
              <div className={`${styles.hubFace} ${styles.hubTop}`}>
                <span className={styles.hubBrand}>TP-LINK</span>
                <span className={styles.hubSku}>UH6120C</span>
              </div>
              <div className={`${styles.hubFace} ${styles.hubBottom}`} />
              <div className={`${styles.hubFace} ${styles.hubFront}`}>
                <span className={styles.portSlot} data-port="hdmi" data-active={selectedPort === "hdmi" ? "" : undefined} title="HDMI 4K 60 Hz" />
                <span className={styles.portSlot} data-port="pd" data-active={selectedPort === "pd" ? "" : undefined} title="USB-C PD 100 W" />
                <span className={styles.portSlot} data-port="usbc" data-active={selectedPort === "usbc" ? "" : undefined} title="USB-C 5 Gbps" />
                <span className={styles.portSlot} data-port="usba" data-active={selectedPort === "usba" ? "" : undefined} title="USB-A 5 Gbps" />
                <span className={styles.portSlot} data-port="usba" data-active={selectedPort === "usba" ? "" : undefined} title="USB-A 5 Gbps" />
              </div>
              <div className={`${styles.hubFace} ${styles.hubBack}`} />
              <div className={`${styles.hubFace} ${styles.hubRight}`}>
                <span className={styles.portSlotEth} data-active={selectedPort === "eth" ? "" : undefined} title="Ethernet RJ45 1 Gbps" />
              </div>
              <div className={`${styles.hubFace} ${styles.hubLeft}`}>
                <span className={styles.hubCable} aria-hidden="true" />
              </div>
            </div>
            <p className={styles.stageHint}>Arrastra para rotar · 118,2 × 43 × 14,3 mm</p>
          </div>

          <div className={styles.viewerControls}>
            <div className={styles.presetRow} role="group" aria-label="Ángulos de cámara">
              {VIEW_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={styles.presetBtn}
                  onClick={() => setRotation({ rx: preset.rx, ry: preset.ry })}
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
                    setSelectedPort(port.id);
                    setRotation(port.preset);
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

          <p className={`${store.muted} caption-2`}>
            Modelo técnico interactivo basado en cotas oficiales. El archivo 3D (.glb) para realidad aumentada en escritorio entra en fase 2.
          </p>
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
