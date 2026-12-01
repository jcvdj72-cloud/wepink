"use client";

import { useActionState, useEffect } from "react";
import { createPortal } from "react-dom";
import { Loader2, PackagePlus, X } from "lucide-react";
import {
  createProductWithPurchaseAndReturn,
  type CreateProductResult,
} from "@/app/admin/compras/actions";

type Props = {
  open: boolean;
  onClose: () => void;
  onCreated: (productId: string, productName: string) => void;
};

const initialState: CreateProductResult = { ok: false };

export function QuickProductForm({ open, onClose, onCreated }: Props) {
  const [state, formAction, pending] = useActionState(
    createProductWithPurchaseAndReturn,
    initialState,
  );

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  // Cuando se crea con éxito, avisar al padre para que seleccione el producto.
  useEffect(() => {
    if (state.ok && state.productId && state.productName) {
      onCreated(state.productId, state.productName);
    }
  }, [state, onCreated]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[85] flex items-end justify-center bg-foreground/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Nuevo producto"
        className="animate-float-in w-full max-w-md rounded-t-[1.75rem] border border-border bg-surface p-5 shadow-2xl sm:rounded-[1.75rem]"
      >
        <div className="flex items-start justify-between gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
            <PackagePlus className="h-5 w-5" aria-hidden />
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-border/50 text-muted transition active:scale-95"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>

        <h2 className="mt-3 font-display text-lg text-foreground">
          Nuevo producto
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          Crea el producto y registra su inversión (compra). Quedará
          seleccionado en la rifa al guardar.
        </p>

        <form action={formAction} className="mt-4 space-y-3">
          <label className="block text-xs font-medium text-muted">
            Nombre / presentación
            <input name="name" required className="field mt-1" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-medium text-muted">
              Precio de venta (Bs.)
              <input
                name="price"
                type="number"
                min="0"
                step="0.01"
                required
                className="field mt-1"
              />
            </label>
            <label className="block text-xs font-medium text-muted">
              Cantidad inicial
              <input
                name="quantity"
                type="number"
                min="0"
                step="1"
                defaultValue="0"
                className="field mt-1"
              />
            </label>
          </div>
          <label className="block text-xs font-medium text-muted">
            Costo de la inversión (Bs.)
            <input
              name="cost"
              type="number"
              min="0"
              step="0.01"
              defaultValue="0"
              className="field mt-1"
            />
            <span className="mt-0.5 block text-[11px] font-normal text-muted">
              Si no es una compra, deja 0. El producto se crea igual.
            </span>
          </label>
          <label className="block text-xs font-medium text-muted">
            Nota (opcional)
            <input name="note" className="field mt-1" />
          </label>

          {state.error ? (
            <p
              role="alert"
              className="rounded-xl bg-rose/50 px-3 py-2 text-sm text-[#8a2f4b]"
            >
              {state.error}
            </p>
          ) : null}
          {state.ok && state.productName ? (
            <p className="rounded-xl bg-primary/10 px-3 py-2 text-sm text-[#8a6d1f]">
              {`Producto “${state.productName}” creado y seleccionado.`}
            </p>
          ) : null}

          <div className="flex flex-col gap-2 sm:flex-row-reverse">
            <button
              type="submit"
              disabled={pending}
              className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-[var(--on-primary)] transition active:scale-[0.99] disabled:opacity-70"
            >
              {pending ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              ) : (
                <PackagePlus className="h-4 w-4" aria-hidden />
              )}
              Crear y seleccionar
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-12 flex-1 rounded-xl border border-border bg-background px-4 text-sm font-semibold text-foreground transition active:scale-[0.99]"
            >
              Cancelar
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
