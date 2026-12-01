"use client";

import { useState, useTransition, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  Minus,
  Plus,
  Check,
  X,
  Eye,
  EyeOff,
  Loader2,
  Package,
  Pencil,
  Upload,
  Camera,
} from "lucide-react";
import type { Product } from "@/lib/products";
import {
  updateStock,
  updatePrice,
  updateAvailability,
  toggleActive,
  uploadProductImage,
  updateProductImages,
  updateProductName,
} from "@/app/admin/actions";

const availabilityLabel: Record<Product["availability"], string> = {
  available: "Disponible",
  made_to_order: "Por encargo",
  sold_out: "Agotado",
};

export function AdminProductCard({
  product,
  categoryName,
}: {
  product: Product;
  categoryName: string | null;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [stock, setStock] = useState(product.stock);
  const [price, setPrice] = useState(String(product.price));
  const [priceSaved, setPriceSaved] = useState(false);
  const [availability, setAvailability] = useState(product.availability);
  const [isActive, setIsActive] = useState(product.is_active);
  const [error, setError] = useState<string | null>(null);

  /* ── Edición inline del nombre ── */
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(product.name);
  const [nameSaved, setNameSaved] = useState(false);
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editingName) nameInputRef.current?.focus();
  }, [editingName]);

  function startEditName() {
    setNameDraft(product.name);
    setEditingName(true);
    setNameSaved(false);
    setError(null);
  }

  function cancelEditName() {
    setNameDraft(product.name);
    setEditingName(false);
    setError(null);
  }

  function saveName() {
    const clean = nameDraft.trim();
    if (clean.length < 2) {
      setError("El nombre debe tener al menos 2 letras.");
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await updateProductName(product.id, clean);
      if (!result.ok) {
        setError(result.error ?? "No se pudo guardar el nombre.");
      } else {
        setEditingName(false);
        setNameSaved(true);
        setTimeout(() => setNameSaved(false), 2000);
        router.refresh();
      }
    });
  }

  function uploadPhoto(file: File) {
    setError(null);
    startTransition(async () => {
      const uploaded = await uploadProductImage(file);
      if (!uploaded.ok || !uploaded.url) {
        setError(uploaded.error ?? "No se pudo subir la foto.");
        return;
      }
      const images = [uploaded.url, ...product.images].slice(0, 6);
      const result = await updateProductImages(product.id, images);
      if (!result.ok) setError(result.error ?? "No se pudo guardar la foto.");
      else router.refresh();
    });
  }

  function removePhoto() {
    setError(null);
    startTransition(async () => {
      const result = await updateProductImages(product.id, []);
      if (!result.ok) {
        setError(result.error ?? "No se pudo quitar la foto.");
      } else {
        router.refresh();
      }
    });
  }

  function changeStock(delta: number) {
    setError(null);
    const optimistic = Math.max(0, stock + delta);
    setStock(optimistic);
    startTransition(async () => {
      const result = await updateStock(product.id, delta);
      if (!result.ok) {
        setStock(stock);
        setError(result.error ?? "No se pudo actualizar el stock.");
      } else if (typeof result.stock === "number") {
        setStock(result.stock);
      }
    });
  }

  function savePrice() {
    setError(null);
    setPriceSaved(false);
    const value = Number(price);
    if (!Number.isFinite(value) || value < 0) {
      setError("El precio no es válido.");
      return;
    }
    startTransition(async () => {
      const result = await updatePrice(product.id, value);
      if (!result.ok) {
        setError(result.error ?? "Precio inválido.");
      } else {
        setPriceSaved(true);
        setTimeout(() => setPriceSaved(false), 2000);
      }
    });
  }

  function changeAvailability(value: Product["availability"]) {
    setError(null);
    const previous = availability;
    setAvailability(value);
    startTransition(async () => {
      const result = await updateAvailability(product.id, value);
      if (!result.ok) {
        setAvailability(previous);
        setError(result.error ?? "No se pudo cambiar el estado.");
      }
    });
  }

  function changeActive() {
    setError(null);
    const previous = isActive;
    setIsActive(!previous);
    startTransition(async () => {
      const result = await toggleActive(product.id, !previous);
      if (!result.ok) {
        setIsActive(previous);
        setError(result.error ?? "No se pudo ocultar o mostrar el producto.");
      }
    });
  }

  return (
    <article
      className={`flex flex-col justify-between rounded-2xl border bg-surface p-4 shadow-soft transition hover:border-primary/40 ${
        isActive ? "border-border" : "border-dashed border-border/80 opacity-75"
      }`}
    >
      {/* Cabecera con imagen, título, categoría y botón de visibilidad */}
      <div className="flex items-start gap-3">
        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-border bg-primarySoft/25">
          {product.images[0] ? (
            <Image
              src={product.images[0]}
              alt={product.name}
              fill
              sizes="80px"
              className="object-cover"
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-primary">
              <Package className="h-6 w-6" aria-hidden />
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-1.5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[10px] uppercase tracking-wider text-muted">
                {categoryName ?? "General"}
              </p>

              {/* Nombre del producto: modo lectura o edición */}
              {editingName ? (
                <div className="mt-0.5 flex items-center gap-1">
                  <input
                    ref={nameInputRef}
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") saveName();
                      if (e.key === "Escape") cancelEditName();
                    }}
                    maxLength={120}
                    className="field h-8 min-w-0 flex-1 px-2 text-sm font-semibold text-foreground"
                    aria-label="Nombre del producto"
                  />
                  <button
                    type="button"
                    onClick={saveName}
                    disabled={pending}
                    aria-label="Guardar nombre"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-white transition active:scale-90 disabled:opacity-50"
                  >
                    <Check className="h-4 w-4" aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={cancelEditName}
                    disabled={pending}
                    aria-label="Cancelar edición"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-foreground transition active:scale-90 disabled:opacity-50"
                  >
                    <X className="h-4 w-4" aria-hidden />
                  </button>
                </div>
              ) : (
                <div className="mt-0.5 flex items-center gap-1">
                  <h3 className="line-clamp-2 min-w-0 flex-1 text-sm font-semibold leading-snug text-foreground">
                    {product.name}
                  </h3>
                  {nameSaved && (
                    <span className="shrink-0 text-[10px] font-medium text-primary">
                      ✓ Guardado
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={startEditName}
                    disabled={pending}
                    aria-label="Editar nombre del producto"
                    title="Cambiar nombre"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-background text-muted transition hover:bg-surface hover:text-foreground active:scale-90 disabled:opacity-50"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </div>
              )}
            </div>

            {/* Botón para ocultar/mostrar con buen margen y área táctil */}
            <button
              type="button"
              onClick={changeActive}
              disabled={pending}
              aria-label={
                isActive
                  ? "Ocultar producto de la tienda"
                  : "Mostrar producto en la tienda"
              }
              title={isActive ? "Visible en tienda" : "Oculto en tienda"}
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition active:scale-95 ${
                isActive
                  ? "border-border bg-background text-foreground hover:bg-surface"
                  : "border-primary/40 bg-primary/10 text-primary"
              }`}
            >
              {isActive ? (
                <Eye className="h-4 w-4" aria-hidden />
              ) : (
                <EyeOff className="h-4 w-4" aria-hidden />
              )}
            </button>
          </div>

          <div className="mt-1 flex items-center gap-2">
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
              {availabilityLabel[availability]}
            </span>
            <span className="text-xs font-bold text-foreground">
              Bs. {product.price}
            </span>
          </div>
        </div>
      </div>

      {/* Separador sutil */}
      <div className="my-3.5 border-t border-border/70" />

      {/* Controles de edición directa, aireados y con espacio lateral */}
      <div className="space-y-3">
        {/* Precio en Bs. */}
        <div>
          <label className="text-[11px] font-medium text-muted block mb-1">
            Precio en Bs.
          </label>
          <div className="flex items-center gap-2">
            <input
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              inputMode="decimal"
              type="number"
              min="0"
              step="0.01"
              className="field h-10 flex-1 px-3 text-sm font-semibold text-foreground"
              aria-label="Precio"
            />
            <button
              type="button"
              onClick={savePrice}
              disabled={pending}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-foreground px-4 text-xs font-semibold text-white shadow-sm transition active:scale-95 disabled:opacity-60"
            >
              {priceSaved ? (
                <>
                  <Check className="h-3.5 w-3.5 text-primary" aria-hidden />
                  Listo
                </>
              ) : (
                "Guardar"
              )}
            </button>
          </div>
        </div>

        {/* Stock y Disponibilidad en 2 columnas con espacio amplio */}
        <div className="grid grid-cols-2 gap-2.5">
          {/* Stepper de Stock */}
          <div>
            <span className="text-[11px] font-medium text-muted block mb-1">
              Stock
            </span>
            <div className="flex h-10 items-center justify-between rounded-xl border border-border bg-background px-1.5 shadow-sm">
              <button
                type="button"
                onClick={() => changeStock(-1)}
                disabled={pending || stock === 0}
                aria-label="Restar una unidad de stock"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-foreground hover:bg-surface active:scale-90 disabled:opacity-30"
              >
                <Minus className="h-3.5 w-3.5" aria-hidden />
              </button>
              <span className="text-sm font-bold tabular-nums text-foreground">
                {stock}
              </span>
              <button
                type="button"
                onClick={() => changeStock(1)}
                disabled={pending}
                aria-label="Sumar una unidad de stock"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-foreground hover:bg-surface active:scale-90 disabled:opacity-30"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden />
              </button>
            </div>
          </div>

          {/* Selector de Disponibilidad */}
          <div>
            <label className="text-[11px] font-medium text-muted block mb-1">
              Disponibilidad
            </label>
            <select
              value={availability}
              onChange={(event) =>
                changeAvailability(
                  event.target.value as Product["availability"],
                )
              }
              disabled={pending}
              className="field h-10 w-full px-2 text-xs font-medium"
              aria-label="Estado del producto"
            >
              <option value="available">Disponible</option>
              <option value="made_to_order">Por encargo</option>
              <option value="sold_out">Agotado</option>
            </select>
          </div>
        </div>

        {/* Subida o cambio de foto */}
        <div className="flex gap-2">
          <label className="flex h-10 flex-1 cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-xl border border-border bg-background px-3 text-xs font-medium text-foreground shadow-sm transition hover:bg-surface active:scale-98">
            <Upload className="h-3.5 w-3.5 text-primary" aria-hidden />
            <span>{product.images[0] ? "Cambiar foto" : "Subir foto"}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) uploadPhoto(file);
              }}
            />
          </label>
          {product.images[0] ? (
            <button
              type="button"
              onClick={removePhoto}
              disabled={pending}
              aria-label="Quitar foto del producto"
              title="Quitar foto"
              className="flex h-10 w-12 shrink-0 touch-manipulation items-center justify-center rounded-xl border border-border bg-background text-red-500 shadow-sm transition hover:bg-surface active:scale-95 disabled:opacity-50"
            >
              <Camera className="h-4 w-4" aria-hidden />
            </button>
          ) : null}
        </div>

        {error ? (
          <p
            role="alert"
            className="rounded-xl bg-rose/40 px-3 py-1.5 text-xs text-foreground"
          >
            {error}
          </p>
        ) : null}

        {pending ? (
          <p className="flex items-center gap-1.5 text-[11px] font-medium text-primary">
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
            Guardando cambios…
          </p>
        ) : null}
      </div>
    </article>
  );
}
