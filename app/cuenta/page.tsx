import type { Metadata } from "next";
import AccountHub from "@/components/auth/AccountHub";
import store from "@/components/store/store.module.css";

export const metadata: Metadata = {
  title: "Mi cuenta",
  description: "Perfil de cliente, pedidos, direcciones y accesos de tu cuenta en NODO.",
};

export default function AccountPage() {
  return (
    <main id="contenido" className={store.wrap}>
      <AccountHub />
    </main>
  );
}
