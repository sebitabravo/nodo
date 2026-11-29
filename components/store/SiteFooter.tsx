import Link from "next/link";
import styles from "./store.module.css";
import { GUIDES } from "@/lib/guides";

export default function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={`${styles.wrap} ${styles.footerGrid}`}>
        <div>
          <p className={styles.wordmark}>NODO</p>
          <p className="body-6">Accesorios para Mac con compatibilidad revisada.</p>
        </div>
        <nav id="guias" aria-label="Guías">
          <p className="body-4">Guías</p>
          <ul>
            {GUIDES.map((guide) => (
              <li key={guide.slug}>
                <Link href={guide.path} className="body-6">{guide.title}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Ayuda">
          <p className="body-4">Ayuda y cuenta</p>
          <ul>
            <li>
              <Link href="/pedidos" className="body-6">
                Mis pedidos
              </Link>
            </li>
            <li>
              <Link href="/direcciones" className="body-6">
                Direcciones guardadas
              </Link>
            </li>
            <li>
              <Link href="/guardados" className="body-6">
                Productos guardados
              </Link>
            </li>
            <li>
              <Link href="/envios" className="body-6">
                Envíos y plazos
              </Link>
            </li>
            <li>
              <Link href="/cambios-y-garantia" className="body-6">
                Cambios, devoluciones y garantía
              </Link>
            </li>
            <li>
              <Link href="/terminos-y-privacidad" className="body-6">
                Términos, privacidad y contacto
              </Link>
            </li>
          </ul>
        </nav>
      </div>
      <div className={`${styles.wrap} ${styles.footerLegal} caption-2`}>
        <p>NODO no es distribuidor oficial de Apple. Mac y MacBook son marcas de Apple Inc.</p>
        <p>Imágenes de referencia: TP-Link para el hub UH6120C e ilustraciones de estudio para los complementos.</p>
      </div>
    </footer>
  );
}
