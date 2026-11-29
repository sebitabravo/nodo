"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { ComponentProps } from "react";
import type MacPickerComponent from "./MacPicker";

const MacPickerDynamic = dynamic(() => import("./MacPicker"), {
  loading: () => (
    <div style={{ minHeight: "108px" }} aria-busy="true">
      <p className="caption-2" style={{ color: "var(--p-muted)", margin: 0 }}>
        Cargando selector de Mac…
      </p>
    </div>
  ),
});

// En la portada el selector aparece tras el recorrido inicial; se carga al acercarse al viewport.
export default function LazyMacPicker(props: ComponentProps<typeof MacPickerComponent>) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setShouldLoad(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin: "500px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={hostRef} style={{ minHeight: shouldLoad ? undefined : "108px" }}>
      {shouldLoad ? (
        <MacPickerDynamic {...props} />
      ) : (
        <p className="caption-2" style={{ color: "var(--p-muted)", margin: 0 }}>
          Selector de compatibilidad por modelo y chip de Mac.
        </p>
      )}
    </div>
  );
}
