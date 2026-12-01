"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ClipboardList,
  Loader2,
  Megaphone,
  Receipt,
  Settings,
  ShoppingBag,
  Ticket,
  type LucideIcon,
} from "lucide-react";

export type QuickAccessAccent = "primary" | "rose" | "soft" | "muted";

/** Identificadores serializables de icono (seguros para Server → Client). */
export type QuickAccessIcon =
  | "products"
  | "reservations"
  | "raffles"
  | "posts"
  | "settings"
  | "expenses";

const ICONS: Record<QuickAccessIcon, LucideIcon> = {
  products: ShoppingBag,
  reservations: ClipboardList,
  raffles: Ticket,
  posts: Megaphone,
  settings: Settings,
  expenses: Receipt,
};

type QuickAccessContentProps = {
  iconKey: QuickAccessIcon;
  title: string;
  detail?: string;
  count?: number;
  accent?: QuickAccessAccent;
};

export function QuickAccessContent({
  iconKey,
  title,
  detail,
  count,
  accent = "primary",
}: QuickAccessContentProps) {
  const Icon = ICONS[iconKey];
  const hasCount = typeof count === "number";
  const accentClass =
    accent === "primary" ? "" : ` quick-tile-icon--${accent}`;

  return (
    <>
      <span className={`quick-tile-icon${accentClass}`} aria-hidden>
        <Icon className="h-5 w-5" />
      </span>

      <span className="mt-3 flex flex-col items-center text-center">
        {hasCount ? (
          <span className="block text-2xl font-semibold leading-none tabular-nums text-foreground">
            {count}
          </span>
        ) : null}
        <span
          className={`block text-base font-semibold leading-tight text-foreground ${
            hasCount ? "mt-1.5" : ""
          }`}
        >
          {title}
        </span>
      </span>

      {detail ? (
        <span className="mt-1 block text-center text-[11px] leading-snug text-foreground/70">
          {detail}
        </span>
      ) : null}
    </>
  );
}

type QuickAccessLinkProps = QuickAccessContentProps & {
  href: string;
  variant?: "default" | "create";
};

/**
 * Tarjeta-botón del menú de /admin. Combina:
 *  - Micro-animación inmediata al pulsar (escala, vía CSS .quick-tile:active).
 *  - Indicador de transición discreto (spinner sobre el icono) que SOLO
 *    aparece si la navegación tarda más de 280 ms, evitando destellos
 *    cuando la página abre rápido (gracias al prefetch de Next.js).
 *  - Respeta los colores de Ajustes (usa var(--primary) y tokens del tema).
 */
export function QuickAccessLink({
  href,
  variant = "default",
  ...content
}: QuickAccessLinkProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <TileShell
      href={href}
      variant={variant}
      pending={pending}
      onClick={() =>
        startTransition(() => {
          router.push(href);
        })
      }
    >
      <QuickAccessContent {...content} />
    </TileShell>
  );
}

/**
 * Tarjeta "Productos e inversiones": un solo botón limpio que lleva al
 * catálogo de productos. Conserva el conteo de productos activos y
 * mantiene /admin/productos y /admin/compras totalmente funcionales.
 */
export function ProductsInvestmentsTile({
  count,
}: {
  count?: number;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const hasCount = typeof count === "number";
  const Icon = ICONS.products;

  return (
    <TileShell
      href="/admin/productos"
      pending={pending}
      onClick={() =>
        startTransition(() => {
          router.push("/admin/productos");
        })
      }
    >
      <span className="quick-tile-icon" aria-hidden>
        <Icon className="h-5 w-5" />
      </span>

      <span className="mt-3 flex flex-col items-center text-center">
        {hasCount ? (
          <span className="block text-2xl font-semibold leading-none tabular-nums text-foreground">
            {count}
          </span>
        ) : null}
        <span
          className={`block text-base font-semibold leading-tight text-foreground ${
            hasCount ? "mt-1.5" : ""
          }`}
        >
          Productos e inversiones
        </span>
      </span>

      <span className="mt-1 flex items-center justify-center gap-1 text-center text-[11px] leading-snug text-foreground/70">
        Ver catálogo y compras
        <ArrowRight className="h-3 w-3 shrink-0" aria-hidden />
      </span>
    </TileShell>
  );
}

/**
 * Envoltorio de tarjeta con prefetch, animación de pulsación (CSS) e
 * indicador de transición discreto que solo aparece si la navegación
 * tarda más de 280 ms.
 */
function TileShell({
  href,
  variant = "default",
  pending,
  onClick,
  children,
}: {
  href: string;
  variant?: "default" | "create";
  pending: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  const showSpinner = useDelayedFlag(pending, 280);

  return (
    <Link
      href={href}
      prefetch
      onClick={onClick}
      aria-busy={pending}
      className={`quick-tile quick-tile--center ${
        variant === "create" ? "quick-tile--create" : ""
      } ${pending ? "quick-tile--pending" : ""}`}
    >
      {children}
      {showSpinner ? (
        <span className="quick-tile-spinner" aria-hidden>
          <Loader2 className="h-4 w-4 animate-spin text-primary" />
        </span>
      ) : null}
    </Link>
  );
}

/**
 * Devuelve `true` solo si `active` permanece true durante `delay` ms.
 * Si la transición termina antes (página rápida), devuelve false → sin
 * destellos. Se resetea automáticamente cuando `active` pasa a false.
 */
function useDelayedFlag(active: boolean, delay: number): boolean {
  const [flag, setFlag] = useState(false);

  useEffect(() => {
    if (!active) {
      // Reset diferido: se ejecuta tras el render, no durante.
      const raf = requestAnimationFrame(() => setFlag(false));
      return () => cancelAnimationFrame(raf);
    }
    const id = setTimeout(() => setFlag(true), delay);
    return () => clearTimeout(id);
  }, [active, delay]);

  return active && flag;
}
