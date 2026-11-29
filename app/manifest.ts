import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "NODO · Accesorios para Mac",
    short_name: "NODO",
    description: "Tienda online chilena de accesorios para Mac con compatibilidad revisada modelo por modelo.",
    start_url: "/",
    display: "standalone",
    background_color: "#f5f5f3",
    theme_color: "#0d0e11",
    lang: "es-CL",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
