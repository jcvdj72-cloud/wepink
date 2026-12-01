"use client";

import { useActionState } from "react";
import { Loader2, MessageCircle, CheckCircle2 } from "lucide-react";
import {
  createManualReservation,
  type ManualReservationState,
} from "@/app/admin/actions";
import { formatBs } from "@/lib/format";

const initialState: ManualReservationState = { error: null };

export function ManualReservationForm({
  products,
}: {
  products: { id: string; name: string; price: number; stock: number; availability: string }[];
}) {
  const [state, formAction, pending] = useActionState(
    createManualReservation,
    initialState,
  );

  if (state.ok) {
    return (
      <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5 text-center">
        <CheckCircle2
          className="mx-auto h-8 w-8 text-primary"
          aria-hidden
        />
        <p className="mt-2 text-sm font-semibold text-foreground">
          Reserva/venta registrada.
        </p>
        <p className="mt-0.5 text-xs text-muted">
          Ya aparece en la lista y descontó stock.
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="text-sm font-medium text-foreground">
          Nombre
          <input
            name="name"
            required
            className="field mt-1 h-11 rounded-xl"
            placeholder="Nombre de la clienta"
          />
        </label>
        <label className="text-sm font-medium text-foreground">
          WhatsApp
          <input
            name="phone"
            required
            inputMode="tel"
            className="field mt-1 h-11 rounded-xl"
            placeholder="7xxxxxxxx"
          />
        </label>
        <label className="text-sm font-medium text-foreground sm:col-span-2">
          Producto
          <select
            name="productId"
            required
            className="field mt-1 h-11 rounded-xl"
            defaultValue=""
          >
            <option value="">— Elige —</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {formatBs(p.price)}
                {p.availability === "made_to_order"
                  ? " (por encargo)"
                  : ` · stock ${p.stock}`}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium text-foreground">
          Cantidad
          <input
            name="quantity"
            type="number"
            min={1}
            defaultValue={1}
            className="field mt-1 h-11 rounded-xl"
          />
        </label>
        <label className="text-sm font-medium text-foreground">
          Nota (opcional)
          <input
            name="notes"
            className="field mt-1 h-11 rounded-xl"
            placeholder="Ej. paga el viernes"
          />
        </label>
      </div>

      <label className="flex items-center gap-2.5 rounded-xl border border-border bg-background/60 px-3.5 py-3 text-sm text-foreground">
        <input
          type="checkbox"
          name="paid"
          className="h-4 w-4 accent-primary"
        />
        Ya pagó (marcar como pagada)
      </label>

      {state.error ? (
        <p
          role="alert"
          className="rounded-xl border border-primary/20 bg-rose/40 px-3.5 py-2.5 text-sm text-foreground"
        >
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 text-base font-semibold text-white shadow-sm transition active:scale-[0.99] disabled:opacity-70"
      >
        {pending ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
        ) : (
          <MessageCircle className="h-4 w-4" aria-hidden />
        )}
        Registrar reserva
      </button>
    </form>
  );
}