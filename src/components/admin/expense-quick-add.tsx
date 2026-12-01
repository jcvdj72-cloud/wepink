"use client";

import {
  useActionState,
  useCallback,
  useEffect,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Receipt, X } from "lucide-react";
import { addExpense, type GastoState } from "@/app/admin/gastos/actions";
import { QuickAccessContent } from "./quick-access-card";

const initialState: GastoState = { error: null };

type Props = {
  className?: string;
  variant?: "default" | "tile";
};

/**
 * Tarjeta de "Gastos" que abre un pop-up rápido encima de la vista actual,
 * sin navegar a otra página. Al guardar, refresca el balance y las ganancias.
 *
 * Sigue el mismo patrón que ProductQuickView (que sí funciona en móvil):
 * el botón dispara `open`, y el diálogo se renderiza directo en el árbol;
 * el propio ExpenseDialog hace createPortal a document.body para escapar
 * del .quick-tile (que tiene `transform` y atraparía un `fixed` directo).
 */
export function ExpenseQuickAdd({
  className = "",
  variant = "default",
}: Props) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const isTile = variant === "tile";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className={
          isTile
            ? "quick-tile quick-tile--center cursor-pointer"
            : `w-full cursor-pointer text-left ${className}`
        }
        style={{
          WebkitTapHighlightColor: "transparent",
          touchAction: "manipulation",
        }}
      >
        {isTile ? (
          <QuickAccessContent
            iconKey="expenses"
            title="Gastos"
            detail="Anotar un gasto"
            accent="rose"
          />
        ) : (
          <>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose/40 text-[#8a2f4b]">
              <Receipt className="h-5 w-5" aria-hidden />
            </span>
            <span className="mt-3 block text-sm font-semibold text-foreground">Gastos</span>
            <span className="mt-0.5 flex items-center gap-1 text-xs text-primary">
              Registrar <ArrowRight className="h-3 w-3" aria-hidden />
            </span>
          </>
        )}
      </button>

      {open ? <ExpenseDialog onClose={close} /> : null}
    </>
  );
}

function ExpenseDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(addExpense, initialState);
  const saved = Boolean(state.ok);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  useEffect(() => {
    if (!saved) return;
    router.refresh();
    const timer = window.setTimeout(onClose, 900);
    return () => window.clearTimeout(timer);
  }, [saved, router, onClose]);

  // Salvaguarda SSR: en servidor no hay document. En cliente, createPortal
  // a document.body saca el diálogo del .quick-tile (transform) y lo monta
  // en la raíz, donde fixed inset-0 responde al viewport real del móvil.
  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-foreground/45 backdrop-blur-sm sm:items-center sm:p-4"
      style={{
        WebkitTapHighlightColor: "transparent",
        touchAction: "manipulation",
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="gasto-dialog-titulo"
        className="animate-float-in flex max-h-[92dvh] w-full max-w-md flex-col overflow-y-auto overscroll-contain rounded-t-[1.75rem] border border-border bg-surface shadow-2xl outline-none sm:rounded-[1.75rem]"
      >
        <div className="flex items-center justify-between gap-3 border-b border-border/70 px-5 py-4">
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-[0.22em] text-muted">
              Gasto
            </p>
            <p
              id="gasto-dialog-titulo"
              className="font-display text-lg text-foreground"
            >
              Anotar un gasto
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-border/50 text-muted transition active:scale-95"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>

        <form action={formAction} className="space-y-3 px-5 py-4">
          <label className="block text-xs font-medium text-muted">
            Monto en Bs.
            <input
              name="amount"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              required
              className="field mt-1"
            />
          </label>
          <label className="block text-xs font-medium text-muted">
            Descripción
            <input
              name="description"
              placeholder="Gasto"
              className="field mt-1"
            />
          </label>
          <button
            type="submit"
            disabled={pending || saved}
            className="flex h-12 w-full items-center justify-center gap-1.5 rounded-xl bg-foreground text-sm font-semibold text-white disabled:opacity-70"
          >
            {pending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            ) : (
              <Receipt className="h-4 w-4" aria-hidden />
            )}
            Guardar gasto
          </button>
          {state.error ? (
            <p
              role="alert"
              className="rounded-xl bg-rose/50 px-3 py-2 text-sm text-[#8a2f4b]"
            >
              {state.error}
            </p>
          ) : null}
          {saved ? (
            <p className="rounded-xl bg-primary/10 px-3 py-2 text-sm text-[#8a6d1f]">
              ¡Gasto guardado! Ya se descontó de tus ganancias.
            </p>
          ) : null}
        </form>
      </div>
    </div>,
    document.body,
  );
}
