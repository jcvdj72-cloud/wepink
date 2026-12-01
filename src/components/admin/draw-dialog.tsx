"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Crown, Loader2, X } from "lucide-react";

type Props = {
  open: boolean;
  paidCount: number;
  defaultCount: number;
  pending?: boolean;
  onConfirm: (count: number) => void;
  onCancel: () => void;
};

export function DrawDialog({
  open,
  paidCount,
  defaultCount,
  pending = false,
  onConfirm,
  onCancel,
}: Props) {
  const max = Math.max(1, paidCount);
  const [count, setCount] = useState(() =>
    Math.min(Math.max(defaultCount, 1), max),
  );

  useEffect(() => {
    if (!open) return;
    const id = window.setTimeout(
      () => setCount(Math.min(Math.max(defaultCount, 1), Math.max(1, paidCount))),
      0,
    );
    return () => window.clearTimeout(id);
  }, [open, defaultCount, paidCount]);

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

  if (!open || typeof document === "undefined") return null;

  const quick = Array.from(new Set([1, 2, 3, 5])).filter((n) => n <= max);

  return createPortal(
    <div
      className="fixed inset-0 z-[85] flex items-end justify-center bg-foreground/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label="Sortear ganadores"
        className="animate-float-in w-full max-w-md rounded-t-[1.75rem] border border-border bg-surface p-5 shadow-2xl sm:rounded-[1.75rem]"
      >
        <div className="flex items-start justify-between gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#b3264a]/15 text-[#b3264a]">
            <Crown className="h-5 w-5" aria-hidden />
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

        <h2 className="mt-3 font-display text-lg text-foreground">
          Sortear ganadores
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          Hay <strong className="text-foreground">{paidCount}</strong> números
          pagados. Elige cuántos ganadores saldrán y confirma.
        </p>

        <label className="mt-4 block text-sm font-medium text-foreground">
          Cantidad de ganadores
          <input
            type="number"
            min={1}
            max={max}
            value={count}
            onChange={(event) => {
              const next = Number(event.target.value);
              setCount(Number.isFinite(next) ? next : 1);
            }}
            className="field mt-1 h-12 w-28 text-lg"
          />
        </label>

        <div className="mt-2 flex flex-wrap gap-1.5">
          {quick.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setCount(n)}
              className={`h-9 min-w-11 rounded-lg px-3 text-sm font-semibold transition active:scale-95 ${
                count === n
                  ? "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]"
                  : "border border-border bg-background text-foreground"
              }`}
            >
              {n}
            </button>
          ))}
        </div>

        <p className="mt-2 text-[11px] text-muted">
          Máximo permitido: {max}. La rifa quedará finalizada.
        </p>

        <div className="mt-5 flex flex-col gap-2 sm:flex-row-reverse">
          <button
            type="button"
            disabled={pending || count < 1 || count > max}
            onClick={() => onConfirm(Math.min(Math.max(count, 1), max))}
            className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#b3264a] px-4 text-sm font-semibold text-white transition active:scale-[0.99] disabled:opacity-60"
          >
            {pending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            ) : (
              <Crown className="h-4 w-4" aria-hidden />
            )}
            Confirmar sorteo
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="h-12 flex-1 rounded-xl border border-border bg-background px-4 text-sm font-semibold text-foreground transition active:scale-[0.99]"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}