import styles from "./store.module.css";
import CartDrawer from "./CartDrawer";
import { HeaderBar } from "./HeaderParts";

// El encabezado se monta en el servidor; el estado de ruta, superficie sobre el héroe y el carro corren en el cliente.
export default function SiteHeader() {
  return (
    <>
      <a className={styles.skip} href="#contenido">
        Saltar al contenido
      </a>
      <HeaderBar cartSlot={<CartDrawer />} />
    </>
  );
}
