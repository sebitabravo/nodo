import styles from "./home.module.css";
import store from "../store/store.module.css";

// Frase editorial fija: sin scroll-reveal decorativo ni repintado de color por palabra.
// Legible al 100% de contraste desde el primer frame y sin JavaScript en el cliente.
export default function Tagline() {
  return (
    <section className={styles.tagline} aria-label="Nuestra regla">
      <div className={store.wrap}>
        <p className={styles.taglineText}>
          Si un dato no tiene fuente ni prueba, no lo publicamos. Así sabes qué funciona con tu Mac antes de pagar.
        </p>
      </div>
    </section>
  );
}
