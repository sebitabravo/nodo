import store from "@/components/store/store.module.css";
import ScrollWorld from "@/components/home/ScrollWorld";
import WordRevealTagline from "@/components/home/WordRevealTagline";
import HeroBanco from "@/components/home/HeroBanco";
import CatalogShowcase from "@/components/home/CatalogShowcase";
import { Close, Guides, HomeFaq } from "@/components/home/HomeSections";

const HOME_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      name: "NODO",
      description: "Tienda online chilena de accesorios para Mac con compatibilidad revisada modelo por modelo.",
      areaServed: "CL",
    },
    {
      "@type": "WebSite",
      name: "NODO",
      inLanguage: "es-CL",
    },
  ],
};

export default function HomePage() {
  return (
    <main id="contenido">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(HOME_JSON_LD) }} />
      <ScrollWorld />
      <WordRevealTagline />
      <div className={store.wrap}>
        <HeroBanco />
      </div>
      <CatalogShowcase />
      <Guides />
      <HomeFaq />
      <Close />
    </main>
  );
}
