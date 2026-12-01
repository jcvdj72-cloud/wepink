"use client";

import { useActionState, useState } from "react";
import { Loader2, PlusCircle, PackagePlus } from "lucide-react";
import { createRaffle, type CreateRaffleState } from "@/app/admin/rifas/actions";
import { BOUTIQUE_PRESETS } from "@/lib/theme-presets";
import {
  RafflePetalPicker,
  raffleColorsFromPreset,
  type RaffleColors,
} from "./raffle-petal-picker";
import { PrizeImageField } from "./prize-image-field";
import { QuickProductForm } from "./quick-product-form";

type ProductOption = { id: string; name: string };

const initialState: CreateRaffleState = { error: null };
const PRESETS = [25, 30, 50, 100];
const EMOJIS = ["💖", "✨", "🌸", "👑", "🎀", "🔒", "💅", "⭐"];

export function CreateRaffleForm({
  products: initialProducts,
}: {
  products: ProductOption[];
}) {
  const [state, formAction, pending] = useActionState(createRaffle, initialState);
  const [total, setTotal] = useState(25);
  const [occupied, setOccupied] = useState<"name" | "emoji">("emoji");
  const [emoji, setEmoji] = useState("💖");
  const [prizeImageUrl, setPrizeImageUrl] = useState("");
  const [selectedPreset, setSelectedPreset] = useState<string>(
    BOUTIQUE_PRESETS[0].id,
  );
  const [colors, setColors] = useState<RaffleColors>(() =>
    raffleColorsFromPreset(BOUTIQUE_PRESETS[0]),
  );
  const [products, setProducts] = useState<ProductOption[]>(initialProducts);
  const [productId, setProductId] = useState("");
  const [productModalOpen, setProductModalOpen] = useState(false);

  return (
    <>
    <form
      action={formAction}
      className="space-y-4 rounded-2xl border border-border bg-surface p-4 shadow-soft"
    >
      <div className="flex items-center justify-between border-b border-border/70 pb-2.5">
        <h2 className="font-display text-base font-semibold text-foreground">
          Nueva rifa
        </h2>
        <span className="text-[10px] uppercase tracking-wider text-muted font-medium">
          Sorteo
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="text-sm text-foreground">
          Título
          <input
            name="title"
            required
            className="field mt-1"
            placeholder="Ej. Rifa del cabello"
          />
        </label>
        <label className="text-sm text-foreground">
          Precio por rifa
          <input
            name="price"
            type="number"
            min={0}
            step="0.01"
            defaultValue="10"
            required
            className="field mt-1"
          />
          <span className="mt-0.5 block text-[11px] font-normal text-muted">
            Costo de cada número
          </span>
        </label>
        <label className="text-sm text-foreground">
          Fecha del sorteo (opcional)
          <input name="drawAt" type="datetime-local" className="field mt-1" />
          <span className="mt-0.5 block text-[11px] font-normal text-muted">
            Te recomendamos indicarla para llevar un mejor control del sorteo.
          </span>
        </label>
        <label className="text-sm text-foreground">
          Producto
          <div className="mt-1 flex gap-2">
            <select
              name="productId"
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="field flex-1"
            >
              <option value="">— Ninguno —</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setProductModalOpen(true)}
              aria-label="Nuevo producto"
              className="inline-flex h-12 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-primary/40 bg-primary/10 px-4 text-sm font-semibold text-primary transition active:scale-95"
            >
              <PackagePlus className="h-4 w-4" aria-hidden />
              <span>Nuevo</span>
            </button>
          </div>
        </label>
      </div>

      <PrizeImageField value={prizeImageUrl} onChange={setPrizeImageUrl} />

      <div>
        <p className="text-sm font-medium text-foreground">Colores de la rifa</p>
        <p className="mt-0.5 text-xs text-muted">
          Toca un pétalo para elegir el estilo de toda la cartilla.
        </p>
        <div className="mt-2">
          <RafflePetalPicker
            selectedId={selectedPreset}
            onSelect={(next, id) => {
              setColors(next);
              setSelectedPreset(id);
            }}
          />
        </div>
        <input type="hidden" name="cardBg" value={colors.cardBg} readOnly />
        <input type="hidden" name="accent" value={colors.accent} readOnly />
        <input
          type="hidden"
          name="availableColor"
          value={colors.availableColor}
          readOnly
        />
        <input
          type="hidden"
          name="reservedColor"
          value={colors.reservedColor}
          readOnly
        />
        <input type="hidden" name="paidColor" value={colors.paidColor} readOnly />
      </div>

      <div>
        <p className="text-sm font-medium text-foreground">Cantidad de números</p>
        <div className="mt-1 flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setTotal(p)}
              className={`h-9 rounded-lg px-3 text-xs font-semibold transition active:scale-95 ${
                total === p
                  ? "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]"
                  : "border border-border bg-background text-foreground"
              }`}
            >
              {p}
            </button>
          ))}
          <input
            name="total"
            type="number"
            min={1}
            value={total}
            onChange={(e) => setTotal(Number(e.target.value))}
            className="field h-9 w-24"
          />
        </div>
      </div>

      <div>
        <p className="text-sm font-medium text-foreground">Columnas</p>
        <div className="mt-1 flex gap-1.5">
          {[5, 10].map((c) => (
            <label
              key={c}
              className="inline-flex items-center gap-1 text-xs text-foreground"
            >
              <input type="radio" name="columns" value={c} defaultChecked={c === 10} />
              {c}
            </label>
          ))}
        </div>
      </div>

      <div>
        <p className="text-sm font-medium text-foreground">
          Números ocupados: mostrar
        </p>
        <div className="mt-1 flex gap-1.5">
          {(["name", "emoji"] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setOccupied(d)}
              className={`h-9 rounded-lg px-3 text-xs font-semibold transition active:scale-95 ${
                occupied === d
                  ? "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]"
                  : "border border-border bg-background text-foreground"
              }`}
            >
              {d === "name" ? "Nombre" : "Emoticón"}
            </button>
          ))}
        </div>
        <input type="hidden" name="occupiedDisplay" value={occupied} />
        {occupied === "emoji" ? (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {EMOJIS.map((e) => (
              <button
                key={e}
                type="button"
                onClick={() => setEmoji(e)}
                className={`h-9 w-9 rounded-lg border text-lg transition active:scale-95 ${
                  emoji === e
                    ? "border-foreground bg-primary/10"
                    : "border-border bg-background"
                }`}
              >
                {e}
              </button>
            ))}
          </div>
        ) : null}
        <input type="hidden" name="occupiedEmoji" value={emoji} />
      </div>

      <label className="flex items-center gap-2 text-sm text-foreground">
        <input type="checkbox" name="showBuyerNames" />
        Mostrar nombre real en la cartilla pública
      </label>

      {state.error ? (
        <p
          role="alert"
          className="rounded-xl bg-rose/50 px-3.5 py-2.5 text-sm text-[#8a2f4b]"
        >
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 text-base font-semibold text-[var(--on-primary)] transition active:scale-[0.99] disabled:opacity-70 sm:w-auto"
      >
        {pending ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
        ) : (
          <PlusCircle className="h-4 w-4" aria-hidden />
        )}
        Crear rifa
      </button>
    </form>
    <QuickProductForm
      open={productModalOpen}
      onClose={() => setProductModalOpen(false)}
      onCreated={(newId, newName) => {
        setProducts((prev) =>
          prev.some((p) => p.id === newId)
            ? prev
            : [...prev, { id: newId, name: newName }],
        );
        setProductId(newId);
        setProductModalOpen(false);
      }}
    />
    </>
  );
}