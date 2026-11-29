"use client";

import dynamic from "next/dynamic";

// En producción la condición es falsa en tiempo de build y el import desaparece del bundle.
const DevDataToggle =
  process.env.NODE_ENV === "development" ? dynamic(() => import("./DevDataToggle"), { ssr: false }) : null;

export default function DevTools() {
  return DevDataToggle ? <DevDataToggle /> : null;
}
