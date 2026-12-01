import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, LockKeyhole } from "lucide-react";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Entrar a Mi tienda",
};

export const instant = false;

export default async function EntrarPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const showAccessError = params.error === "sin-acceso";

  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden px-5 py-10">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_0%,#F7D6E0_0%,transparent_50%),radial-gradient(circle_at_90%_100%,#F3E3B3_0%,transparent_45%)] opacity-70"
      />

      <section className="glass animate-float-in relative w-full max-w-sm rounded-[1.75rem] p-7">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted transition hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
          Volver a la tienda
        </Link>

        <div className="mt-6 flex h-11 w-11 items-center justify-center rounded-full border border-primary/30 bg-primary/10 text-primary">
          <LockKeyhole className="h-5 w-5" aria-hidden />
        </div>

        <h1 className="mt-4 font-display text-3xl text-foreground">Mi tienda</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Entra con tu correo para gestionar tus productos, reservas y rifas.
        </p>

        {showAccessError ? (
          <p
            role="alert"
            className="mt-4 rounded-xl bg-rose/50 px-3.5 py-2.5 text-sm leading-snug text-[#8a2f4b]"
          >
            Tu cuenta entró, pero todavía no tiene permiso de administración.
          </p>
        ) : null}

        <LoginForm />
      </section>
    </main>
  );
}
