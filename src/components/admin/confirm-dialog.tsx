"use client";

import { useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, Loader2, X } from "lucide-react";

type Props = {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  pending?: boolean;
  pendingLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  danger = false,
  pending = false,
  pendingLabel = "Procesando...",
  onConfirm,
  onCancel,
}: Props) {
  // Montaje en cliente para evitar mismatch de hidratación con createPortal.
  // useSyncExternalStore devuelve false en SSR y true en cliente, sin disparar
  // setState dentro de un effect.
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onCancel();
    }
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onCancel]);

  if (!open || !mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-end justify-center bg-foreground/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        className="animate-float-in w-full max-w-md rounded-t-[1.75rem] border border-border bg-surface p-5 shadow-2xl sm:rounded-[1.75rem]"
      >
        <div className="flex items-start justify-between gap-3">
          <span
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
              danger ? "bg-rose/50 text-[#8a2f4b]" : "bg-primary/15 text-primary"
            }`}
          >
            <AlertTriangle className="h-5 w-5" aria-hidden />
          </span>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cerrar"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-border/50 text-muted transition active:scale-95"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>

        <h2 className="mt-3 font-display text-lg text-foreground">{title}</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">{description}</p>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row-reverse">
          <button
            type="button"
            onClick={onConfirm}
            disabled={pending}
            className={`inline-flex h-14 flex-1 items-center justify-center gap-2 rounded-2xl px-5 text-base font-bold text-white shadow-md transition active:scale-[0.98] disabled:opacity-70 ${
              danger ? "bg-[#b3264a]" : "bg-foreground"
            }`}
          >
            {pending ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
                {pendingLabel}
              </>
            ) : (
              confirmLabel
            )}
          </button>
          <button
            type="button"
            onClick={onCancel}
            disabled={pending}
            className="h-14 flex-1 rounded-2xl border-2 border-border bg-background px-5 text-base font-bold text-foreground shadow-sm transition active:scale-[0.98] disabled:opacity-70"
          >
            {cancelLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}