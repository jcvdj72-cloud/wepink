"use client";

import { useActionState, useState } from "react";
import { Loader2, PlusCircle, ShoppingCart, AlertTriangle } from "lucide-react";
import {
  registerPurchase,
  createProductWithPurchase,
  type CompraState,
} from "@/app/admin/compras/actions";

type ProductOption = {
  id: string;
  name: string;
  stock: number;
  price: number;
};

const initialState: CompraState = { error: null };

export function PurchaseForm({ products }: { products: ProductOption[] }) {
  const [existingState, existingAction, existingPending] = useActionState(
    registerPurchase,
    initialState,
  );
  const [newState, newAction, newPending] = useActionState(
    createProductWithPurchase,
    initialState,
  );

  const [selectedId, setSelectedId] = useState("");
  const selected = products.find((p) => p.id === selectedId);

  return (
    <div className="space-y-4">
      <p className="flex gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-sm leading-snug text-[#8a6d1f] ring-1 ring-amber-200">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        <span>
          Si la presentación, tamaño o variante es distinta (por ejemplo 500 ml
          vs 1 L), crea un producto nuevo; no lo mezcles con otro.
        </span>
      </p>

      <section className="rounded-2xl border border-border bg-surface p-4">
        <h2 className="text-sm font-semibold text-foreground">
          Producto que ya existe
        </h2>
        <p className="mt-0.5 text-xs text-muted">
          Suma unidades al producto actual.
        </p>
        <form action={existingAction} className="mt-3 space-y-3">
          <label className="block text-xs font-medium text-muted">
            Producto
            <select
              name="productId"
              required
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="field mt-1"
            >
              <option value="">Elige un producto</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.stock} disp.)
                </option>
              ))}
            </select>
          </label>
          {selected ? (
            <p className="text-xs text-muted">
              Precio de venta: Bs. {selected.price.toFixed(2)} · Disponibles:{" "}
              {selected.stock}
            </p>
          ) : null}
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-medium text-muted">
              Cantidad
              <input
                name="quantity"
                type="number"
                min="1"
                step="1"
                required
                className="field mt-1"
              />
            </label>
            <label className="block text-xs font-medium text-muted">
              Costo en Bs.
              <input
                name="cost"
                type="number"
                min="0"
                step="0.01"
                required
                className="field mt-1"
              />
            </label>
          </div>
          <label className="block text-xs font-medium text-muted">
            Nota (opcional)
            <input name="note" className="field mt-1" />
          </label>
          <button
            type="submit"
            disabled={existingPending}
            className="flex h-12 w-full items-center justify-center gap-1.5 rounded-xl bg-foreground text-sm font-semibold text-white disabled:opacity-70"
          >
            {existingPending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            ) : (
              <ShoppingCart className="h-4 w-4" aria-hidden />
            )}
            Registrar compra / producto
          </button>
          {existingState.error ? (
            <p
              role="alert"
              className="rounded-xl bg-rose/50 px-3 py-2 text-sm text-[#8a2f4b]"
            >
              {existingState.error}
            </p>
          ) : null}
          {existingState.ok ? (
            <p className="rounded-xl bg-primary/10 px-3 py-2 text-sm text-[#8a6d1f]">
              ¡Inversión registrada! Se sumaron las unidades al producto.
            </p>
          ) : null}
        </form>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-4">
        <h2 className="text-sm font-semibold text-foreground">
          Producto nuevo (presentación distinta)
        </h2>
        <p className="mt-0.5 text-xs text-muted">
          Crea un producto nuevo y registra su primera inversión.
        </p>
        <form action={newAction} className="mt-3 space-y-3">
          <label className="block text-xs font-medium text-muted">
            Nombre / presentación
            <input name="name" required className="field mt-1" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-medium text-muted">
              Precio de venta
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
                required
                className="field mt-1"
              />
            </label>
          </div>
          <label className="block text-xs font-medium text-muted">
            Costo en Bs.
            <input
              name="cost"
              type="number"
              min="0"
              step="0.01"
              required
              className="field mt-1"
            />
          </label>
          <label className="block text-xs font-medium text-muted">
            Nota (opcional)
            <input name="note" className="field mt-1" />
          </label>
          <button
            type="submit"
            disabled={newPending}
            className="flex h-12 w-full items-center justify-center gap-1.5 rounded-xl bg-primary text-sm font-semibold text-[#2b1f26] disabled:opacity-70"
          >
            {newPending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            ) : (
              <PlusCircle className="h-4 w-4" aria-hidden />
            )}
            Registrar compra / producto
          </button>
          {newState.error ? (
            <p
              role="alert"
              className="rounded-xl bg-rose/50 px-3 py-2 text-sm text-[#8a2f4b]"
            >
              {newState.error}
            </p>
          ) : null}
          {newState.ok ? (
            <p className="rounded-xl bg-primary/10 px-3 py-2 text-sm text-[#8a6d1f]">
              ¡Producto creado e inversión registrada!
            </p>
          ) : null}
        </form>
      </section>
    </div>
  );
}
