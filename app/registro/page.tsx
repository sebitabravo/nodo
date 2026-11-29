import type { Metadata } from "next";
import AuthForm from "@/components/auth/AuthForm";
import store from "@/components/store/store.module.css";

export const metadata: Metadata = {
  title: "Crear cuenta",
  description: "Crea tu cuenta de cliente en NODO.",
};

export default function RegisterPage() {
  return (
    <main id="contenido" className={store.wrap}>
      <AuthForm mode="register" />
    </main>
  );
}
