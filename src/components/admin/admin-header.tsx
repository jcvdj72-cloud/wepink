"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Store, ArrowUpRight, ArrowLeft } from "lucide-react";
import { salir } from "@/app/admin/actions";

export function AdminHeader({ storeName }: { storeName: string }) {
  const pathname = usePathname();
  const router = useRouter();
  // Todas las vistas del panel llevan botón "Volver", salvo el panel principal
  // y la sección de Gasto (que se deja intacta).
  const showBack = pathname !== "/admin" && pathname !== "/admin/gastos";

  function goBack() {
    const ref = typeof document !== "undefined" ? document.referrer : "";
    if (ref) {
      try {
        if (new URL(ref).origin === window.location.origin) {
          router.back();
          return;
        }
      } catch {
        /* referente inválido: se usa el panel principal */
      }
    }
    router.push("/admin");
  }

  return (
    <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-3 px-4">
        <div className="flex min-w-0 items-center gap-2">
          {showBack ? (
            <button
              type="button"
              onClick={goBack}
              aria-label="Volver"
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-sm font-medium text-muted transition active:scale-95"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden />
              <span className="hidden sm:inline">Volver</span>
            </button>
          ) : null}

          <Link href="/admin" className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
              <Store className="h-4.5 w-4.5" aria-hidden />
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-sm font-semibold text-foreground">
                {storeName}
              </span>
              <span className="block text-[10px] uppercase tracking-[0.2em] text-muted">
                Panel · Pro
              </span>
            </span>
          </Link>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <Link
            href="/"
            aria-label="Ver mi tienda"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-muted transition active:scale-95"
          >
            <ArrowUpRight className="h-4 w-4" aria-hidden />
          </Link>
          <form action={salir}>
            <button
              type="submit"
              aria-label="Salir del panel"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-muted transition active:scale-95"
            >
              <LogOut className="h-4 w-4" aria-hidden />
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}