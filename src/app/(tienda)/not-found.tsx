import Link from "next/link";
import { ArrowLeft, SearchX } from "lucide-react";

export default function TiendaNotFound() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col items-center px-5 py-16 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/12 text-primary">
        <SearchX className="h-6 w-6" aria-hidden />
      </span>

      <h1 className="mt-5 font-display text-3xl text-foreground">
        No encontramos esta página
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Puede que el producto ya no esté disponible o que el enlace haya
        cambiado.
      </p>

      <Link
        href="/catalogo"
        className="mt-6 inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-foreground px-6 text-base font-semibold text-white"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Ir al catálogo
      </Link>
    </main>
  );
}
