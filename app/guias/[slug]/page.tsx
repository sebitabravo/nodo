import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import prose from "@/components/store/prose.module.css";
import store from "@/components/store/store.module.css";
import { SourceNote, TestLabel } from "@/components/store/ui";
import { PRODUCT } from "@/lib/catalog";
import { GUIDES, findGuide } from "@/lib/guides";

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const guide = findGuide(slug);
  if (!guide) return { title: "Guía no encontrada" };
  return {
    title: guide.title,
    description: guide.summary,
  };
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = findGuide(slug);
  if (!guide) notFound();

  const otherGuide = GUIDES.find((g) => g.slug !== guide.slug);

  return (
    <main id="contenido" className={store.wrap}>
      <nav aria-label="Ruta" className={`${store.crumbs} caption-2`}>
        <Link href="/">Inicio</Link>
        <span aria-hidden="true">/</span>
        <Link href="/#guias">Guías</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{guide.title}</span>
      </nav>

      <article className={prose.article}>
        <h1 className="heading-2">{guide.title}</h1>
        <p className={`${prose.meta} caption-2`}>
          <TestLabel state="spec" />
          <span>{guide.readingTime}</span>
          <span>Consultado el {guide.updated}</span>
        </p>
        <p className={`${prose.lead} body-2`}>{guide.lead}</p>

        {guide.sections.map((section) => (
          <section key={section.id} id={section.id} className={prose.block} aria-labelledby={`${section.id}-title`}>
            <h2 id={`${section.id}-title`} className="heading-5">
              {section.heading}
            </h2>
            {section.paragraphs.map((p) => (
              <p key={p} className="body-3">
                {p}
              </p>
            ))}
            {section.bullets && (
              <ul className="body-3">
                {section.bullets.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
            {section.note && (
              <div className={prose.note}>
                <TestLabel state="spec" />
                <p className="caption-2">{section.note}</p>
              </div>
            )}
          </section>
        ))}

        <section className={prose.block} aria-labelledby="fuentes-title">
          <h2 id="fuentes-title" className="heading-6">
            Fuentes usadas en esta guía
          </h2>
          <ul className={prose.sources}>
            {guide.sources.map((src) => (
              <li key={src}>
                <SourceNote source={src} />
              </li>
            ))}
          </ul>

          <div className={prose.actions}>
            <Link href="/compatibilidad" className={`${store.button} button-md`}>
              Revisar si funciona con mi Mac
            </Link>
            <Link href={PRODUCT.path} className={store.inlineLink}>
              Ver ficha del {PRODUCT.brand} {PRODUCT.model}
            </Link>
          </div>
        </section>

        {otherGuide && (
          <section className={prose.block} aria-labelledby="otra-guia-title">
            <h2 id="otra-guia-title" className="heading-6">
              Sigue leyendo
            </h2>
            <p className="body-3">
              <Link href={otherGuide.path} className={store.inlineLink}>
                {otherGuide.title}
              </Link>
            </p>
          </section>
        )}
      </article>
    </main>
  );
}
