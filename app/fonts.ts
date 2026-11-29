import { Figtree, Martian_Mono, Sora } from "next/font/google";

// next/font descarga solo los pesos reales definidos en styles/text.css (DESIGN.md, sección 6).
const sora = Sora({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-sora",
  display: "swap",
});
const figtree = Figtree({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-figtree",
  display: "swap",
});
const martianMono = Martian_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-martian-mono",
  display: "swap",
  preload: false,
});

export const fontVariables = `${sora.variable} ${figtree.variable} ${martianMono.variable}`;
