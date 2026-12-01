"use client";

import { useActionState, useRef } from "react";
import { Loader2, Receipt } from "lucide-react";
import { addExpense, type GastoState } from "@/app/admin/gastos/actions";

const initialState: GastoState = { error: null };

export function ExpenseForm() {
  const [state, formAction, pending] = useActionState(addExpense, initialState);
  const descriptionRef = useRef<HTMLInputElement>(null);

  return (
    <form
      action={formAction}
      className="space-y-3 rounded-2xl border border-border bg-surface p-4"
    >
      <label className="block text-xs font-medium text-muted">
        Monto en Bs.
        <input
          name="amount"
          type="number"
          min="0"
          step="0.01"
          required
          className="field mt-1"
        />
      </label>
      <label className="block text-xs font-medium text-muted">
        Descripción
        <input
          ref={descriptionRef}
          name="description"
          className="field mt-1"
        />
      </label>
      <button
        type="button"
        onClick={() => {
          if (descriptionRef.current) descriptionRef.current.value = "Gasto";
        }}
        className="rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-foreground"
      >
        Gasto
      </button>
      <button
        type="submit"
        disabled={pending}
        className="flex h-12 w-full items-center justify-center gap-1.5 rounded-xl bg-foreground text-sm font-semibold text-white disabled:opacity-70"
      >
        {pending ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
        ) : (
          <Receipt className="h-4 w-4" aria-hidden />
        )}
        Registrar gasto
      </button>
      {state.error ? (
        <p
          role="alert"
          className="rounded-xl bg-rose/50 px-3 py-2 text-sm text-[#8a2f4b]"
        >
          {state.error}
        </p>
      ) : null}
      {state.ok ? (
        <p className="rounded-xl bg-primary/10 px-3 py-2 text-sm text-[#8a6d1f]">
          ¡Gasto registrado!
        </p>
      ) : null}
    </form>
  );
}
