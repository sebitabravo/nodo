import styles from "./store.module.css";
import CartDrawer from "./CartDrawer";
import { HeaderNav } from "./HeaderParts";

// El encabezado se renderiza en el servidor; solo la navegación activa y el carro corren en el cliente.
export default function SiteHeader() {
  return (
    <>
      <a className={styles.skip} href="#contenido">
        Saltar al contenido
      </a>
      <header className={styles.header}>
        <div className={`${styles.wrap} ${styles.headerInner}`}>
          <HeaderNav />
          <CartDrawer />
        </div>
      </header>
    </>
  );
}
