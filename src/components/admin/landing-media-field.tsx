"use client";

import { useEffect, useRef, useState } from "react";
import { Film, ImageIcon, Loader2, Upload, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  uploadLandingMedia,
  prepareVideoUpload,
} from "@/app/admin/ajustes/actions";

type Props = {
  /** Etiqueta clara de qué sección/espacio de la landing es. */
  label: string;
  /** Descripción corta (medidas y tipo) para la administradora. */
  hint: string;
  /** Clave interna que se envía al servidor (landing_<key>). */
  name: string;
  /** Clave usada al subir el archivo (ej. "heroImage", "video1"). */
  storageKey: string;
  /** URL actual (de Ajustes o fallback de la landing). */
  initialUrl: string | null;
  /** Si acepta video además de imagen. */
  acceptVideo?: boolean;
};

const MAX_IMAGE_MB = 5;
const MAX_VIDEO_MB = 50;
const MIN_VIDEO_SECONDS = 2;
const MAX_VIDEO_SECONDS = 30;

/**
 * Campo para subir/reemplazar un medio (imagen o video) de la portada
 * de la landing desde Ajustes. Conserva el medio actual como valor por
 * defecto: si no se sube nada nuevo, se mantiene la URL existente.
 *
 * Las imágenes se suben vía Server Action al bucket `catalogo`.
 * Los videos se suben directo desde el navegador al bucket `videos`
 * (evita el límite de 1 MB de las Server Actions).
 *
 * También permite pegar una URL manualmente (útil para videos externos).
 */
export function LandingMediaField({
  label,
  hint,
  name,
  storageKey,
  initialUrl,
  acceptVideo = false,
}: Props) {
  const [url, setUrl] = useState(initialUrl ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const objectUrlRef = useRef<string | null>(null);

  function clearObjectUrl() {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }

  useEffect(() => clearObjectUrl, []);

  /** Valida peso y duración de un video antes de subirlo. */
  async function validateVideo(file: File): Promise<string | null> {
    if (file.size > MAX_VIDEO_MB * 1024 * 1024) {
      return `El video supera los ${MAX_VIDEO_MB} MB.`;
    }
    // Leer la duración del video desde el navegador.
    return new Promise((resolve) => {
      const video = document.createElement("video");
      video.preload = "metadata";
      const objectUrl = URL.createObjectURL(file);
      objectUrlRef.current = objectUrl;
      video.onloadedmetadata = () => {
        URL.revokeObjectURL(objectUrl);
        objectUrlRef.current = null;
        const duration = video.duration;
        if (!Number.isFinite(duration)) {
          resolve(null); // no se pudo leer; dejar pasar
          return;
        }
        if (duration < MIN_VIDEO_SECONDS) {
          resolve(
            `El video dura ${duration.toFixed(1)} s. El mínimo es ${MIN_VIDEO_SECONDS} s.`,
          );
          return;
        }
        if (duration > MAX_VIDEO_SECONDS) {
          resolve(
            `El video dura ${duration.toFixed(1)} s. El máximo es ${MAX_VIDEO_SECONDS} s.`,
          );
          return;
        }
        resolve(null);
      };
      video.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        objectUrlRef.current = null;
        resolve(null); // no bloquear si no se puede leer
      };
      video.src = objectUrl;
    });
  }

  /** Sube un video directo desde el navegador al bucket `videos`. */
  async function handleVideoFile(file: File) {
    const validationError = await validateVideo(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    const contentType =
      file.type && file.type.startsWith("video/")
        ? file.type
        : /\.mov$/i.test(file.name)
          ? "video/quicktime"
          : /\.webm$/i.test(file.name)
            ? "video/webm"
            : "video/mp4";

    setBusy(true);
    setError(null);
    try {
      // 1) Pedir al servidor que prepare la ruta (verifica admin + crea bucket).
      const prep = await prepareVideoUpload(
        storageKey,
        file.name,
        file.size,
        contentType,
      );
      if (!prep.ok || !prep.path || !prep.bucket) {
        setError(prep.error ?? "No se pudo preparar la subida del video.");
        return;
      }

      // 2) Subir directo desde el navegador (sin límite de 1 MB).
      const supabase = createClient();
      const { error: uploadError } = await supabase.storage
        .from(prep.bucket)
        .upload(prep.path, file, {
          contentType,
          upsert: false,
        });

      if (uploadError) {
        setError(`No se pudo subir el video. ${uploadError.message}`);
        return;
      }

      // 3) Obtener la URL pública.
      const { data } = supabase.storage
        .from(prep.bucket)
        .getPublicUrl(prep.path);
      setUrl(data.publicUrl);
    } catch {
      setError("No se pudo subir el video. Intenta de nuevo.");
    } finally {
      setBusy(false);
    }
  }

  /** Sube una imagen vía Server Action al bucket `catalogo`. */
  async function handleImageFile(file: File) {
    setBusy(true);
    setError(null);
    try {
      const result = await uploadLandingMedia(storageKey, file);
      if (!result.ok || !result.url) {
        setError(result.error ?? "No se pudo subir la imagen.");
        return;
      }
      setUrl(result.url);
    } catch {
      setError("No se pudo subir la imagen. Intenta de nuevo.");
    } finally {
      setBusy(false);
    }
  }

  async function handleFile(file: File) {
    setError(null);
    clearObjectUrl();

    const isVideo =
      file.type.startsWith("video/") ||
      /\.(mp4|webm|mov|m4v|ogv)$/i.test(file.name);
    if (isVideo && acceptVideo) {
      await handleVideoFile(file);
    } else {
      await handleImageFile(file);
    }
  }

  function remove() {
    clearObjectUrl();
    setUrl("");
    setError(null);
  }

  const isVideo = /\.(mp4|webm|mov|m4v|ogv)$/i.test(url);
  const accept = acceptVideo
    ? "image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime"
    : "image/jpeg,image/png,image/webp";

  // Etiqueta de formatos y límites según el tipo de campo.
  const limitsText = acceptVideo
    ? `Imágenes: JPG/PNG/WebP · máx. ${MAX_IMAGE_MB} MB. Video: MP4/WebM/MOV · máx. ${MAX_VIDEO_MB} MB · máx. ${MAX_VIDEO_SECONDS} s · vertical 9:16 1080×1920 px.`
    : `JPG/PNG/WebP · máx. ${MAX_IMAGE_MB} MB.`;

  return (
    <div className="rounded-2xl border border-border bg-background/60 p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <span className="block text-sm font-medium text-foreground">
            {label}
          </span>
          <span className="mt-0.5 block text-[11px] leading-snug text-muted">
            {hint}
          </span>
        </div>
        {url ? (
          <button
            type="button"
            onClick={remove}
            disabled={busy}
            aria-label={`Quitar ${label.toLowerCase()}`}
            className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full border border-border bg-surface px-3 text-xs font-medium text-foreground transition active:scale-95 disabled:opacity-50"
          >
            <X className="h-3.5 w-3.5 text-red-500" aria-hidden />
            Quitar
          </button>
        ) : null}
      </div>

      <div className="mt-2 flex items-center gap-3">
        <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-surface">
          {url ? (
            isVideo ? (
              failedUrl === url ? (
                <Film className="h-6 w-6 text-primary" aria-hidden />
              ) : (
                <video
                  src={url}
                  className="h-full w-full object-cover"
                  muted
                  playsInline
                  preload="auto"
                  onError={() => setFailedUrl(url)}
                  aria-label={label}
                />
              )
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={url}
                alt={label}
                className="h-full w-full object-contain"
              />
            )
          ) : acceptVideo ? (
            <Film className="h-6 w-6 text-primary" aria-hidden />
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
          <span>{url ? "Cambiar" : "Subir"}</span>
          <input
            type="file"
            accept={accept}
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

      <p className="mt-1.5 text-[10px] leading-snug text-muted">{limitsText}</p>

      <label className="mt-2 block text-[11px] text-muted">
        O pega una URL
        <input
          type="url"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          placeholder="https://…"
          className="field mt-1 h-9 text-xs"
        />
      </label>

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
