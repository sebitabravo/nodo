import StorefrontHero from "@/components/home/StorefrontHero";
import CatalogShowcase from "@/components/home/CatalogShowcase";
import HomeCompatibility from "@/components/home/HomeCompatibility";
import { HomeFaq } from "@/components/home/HomeSections";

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
      <StorefrontHero />
      <CatalogShowcase />
      <HomeCompatibility />
      <HomeFaq />
    </main>
  );
}
