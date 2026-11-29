import type { Metadata } from "next";
import AuthForm from "@/components/auth/AuthForm";
import store from "@/components/store/store.module.css";

export const metadata: Metadata = {
  title: "Ingresar",
  description: "Inicia sesión como cliente o administrador en NODO.",
};

export default function LoginPage() {
  return (
    <main id="contenido" className={store.wrap}>
      <AuthForm mode="login" />
    </main>
  );
}
