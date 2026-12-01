"use client";

import { useEffect, useRef, useState } from "react";
import { ImageIcon, Loader2, Upload, X } from "lucide-react";
import { uploadBrandImage } from "@/app/admin/ajustes/actions";

type Props = {
  label: string;
  name: string;
  kind: "logo" | "qr";
  initialUrl: string | null;
};

export function BrandImageField({ label, name, kind, initialUrl }: Props) {
  const [url, setUrl] = useState(initialUrl ?? "");
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const objectUrlRef = useRef<string | null>(null);

  function clearObjectUrl() {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }

  useEffect(() => clearObjectUrl, []);

  async function handleFile(file: File) {
    setError(null);
    clearObjectUrl();

    const localPreview = file.type.startsWith("image/")
      ? URL.createObjectURL(file)
      : null;
    objectUrlRef.current = localPreview;
    setPreview(localPreview);
    setBusy(true);

    try {
      const result = await uploadBrandImage(kind, file);
      if (!result.ok || !result.url) {
        setError(result.error ?? "No se pudo subir la imagen.");
        setPreview(null);
        clearObjectUrl();
        return;
      }
      setUrl(result.url);
      setPreview(result.url);
      clearObjectUrl();
    } catch {
      setError("No se pudo subir la imagen.");
      setPreview(null);
      clearObjectUrl();
    } finally {
      setBusy(false);
    }
  }

  function remove() {
    clearObjectUrl();
    setPreview(null);
    setUrl("");
    setError(null);
  }

  const shown = preview ?? url;

  return (
    <div className="rounded-2xl border border-border bg-background/60 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-foreground">{label}</span>
        {shown ? (
          <button
            type="button"
            onClick={remove}
            disabled={busy}
            aria-label={`Quitar ${label.toLowerCase()}`}
            className="inline-flex h-9 items-center gap-1 rounded-full border border-border bg-surface px-3 text-xs font-medium text-foreground transition active:scale-95 disabled:opacity-50"
          >
            <X className="h-3.5 w-3.5 text-red-500" aria-hidden />
            Quitar
          </button>
        ) : null}
      </div>

      <div className="mt-2 flex items-center gap-3">
        <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-surface">
          {shown ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={shown}
              alt={label}
              className="h-full w-full object-contain"
            />
          ) : (
            <ImageIcon className="h-6 w-6 text-primary" aria-hidden />
          )}
          {busy ? (
            <span className="absolute inset-0 flex items-center justify-center bg-surface/70">
              <Loader2 className="h-5 w-5 animate-spin text-primary" aria-hidden />
            </span>
          ) : null}
        </div>

        <label className="flex h-11 flex-1 cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-foreground shadow-sm transition hover:bg-background active:scale-[0.98]">
          <Upload className="h-4 w-4 text-primary" aria-hidden />
          <span>{shown ? "Cambiar imagen" : "Subir imagen"}</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            disabled={busy}
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) handleFile(file);
              event.target.value = "";
            }}
          />
        </label>
      </div>

      <p className="mt-1.5 text-[10px] leading-snug text-muted">
        JPG/PNG/WebP · máx. 5 MB.
      </p>

      <input type="hidden" name={name} value={url} readOnly />

      {error ? (
        <p
          role="alert"
          className="mt-2 rounded-xl bg-rose/40 px-3 py-1.5 text-xs text-foreground"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}