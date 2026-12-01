"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Download,
  FileText,
  ImageIcon,
  Loader2,
  QrCode,
  Upload,
  X,
} from "lucide-react";
import { formatBs } from "@/lib/format";
import type { ProductAvailability, ThemeConfig } from "@/types/database.types";
import { themeStyle, type ThemeStyle } from "@/lib/settings";

export type ReserveProductInfo = {
  id: string;
  name: string;
  price: number;
  availability: ProductAvailability;
};

export type ReserveSettingsInfo = {
  storeName: string;
  whatsapp: string;
  qrUrl: string | null;
  paymentInstructions: string;
  ttlMinutes: number;
  theme?: Required<ThemeConfig>;
};

type ReservationResult = {
  reservationId: string;
  code: string;
  total: number;
  expiresAt: string;
};

type Step = 1 | 2 | 3 | 4;

type Props = {
  product: ReserveProductInfo;
  settings: ReserveSettingsInfo;
  onClose: () => void;
};

function ttlText(minutes: number): string {
  if (minutes < 60) return `${minutes} minutos`;
  const hours = Math.round((minutes / 60) * 10) / 10;
  return hours === 1 ? "1 hora" : `${hours} horas`;
}

const STEPS: { id: Step; label: string }[] = [
  { id: 1, label: "Tus datos" },
  { id: 2, label: "Pago QR" },
  { id: 3, label: "Comprobante" },
];

const ALLOWED_PROOF_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
];
const MAX_PROOF_BYTES = 10 * 1024 * 1024;

export function ReservationDialog({ product, settings, onClose }: Props) {
  const [step, setStep] = useState<Step>(1);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<
    Partial<Record<"name" | "phone", string>>
  >({});
  const [result, setResult] = useState<ReservationResult | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<string | null>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const phoneInputRef = useRef<HTMLInputElement>(null);

  function updatePreview(next: string | null) {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = next;
    setPreview(next);
  }

  function handleFileChange(selected: File | null) {
    if (!selected) {
      setFile(null);
      updatePreview(null);
      return;
    }
    if (!ALLOWED_PROOF_TYPES.includes(selected.type)) {
      setFile(null);
      updatePreview(null);
      setError(
        "Formato no permitido. Sube una imagen JPG, PNG, WEBP o un PDF.",
      );
      return;
    }
    if (selected.size <= 0) {
      setFile(null);
      updatePreview(null);
      setError("El comprobante está vacío.");
      return;
    }
    if (selected.size > MAX_PROOF_BYTES) {
      setFile(null);
      updatePreview(null);
      setError("El comprobante es muy grande. Usa uno de hasta 10 MB.");
      return;
    }
    setFile(selected);
    setError(null);
    updatePreview(
      selected.type.startsWith("image/")
        ? URL.createObjectURL(selected)
        : null,
    );
  }

  function clearFile() {
    setFile(null);
    updatePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    };
  }, [onClose]);

  function focusInvalidField(key: "name" | "phone") {
    const ref = key === "name" ? nameInputRef : phoneInputRef;
    requestAnimationFrame(() => {
      ref.current?.focus();
      ref.current?.scrollIntoView({ block: "center", behavior: "smooth" });
    });
  }

  async function handleCreate() {
    // Validación en cliente, campo por campo (igual que el servidor).
    const next: Partial<Record<"name" | "phone", string>> = {};
    if (name.trim().length < 2) {
      next.name = "Escribe tu nombre para la reserva.";
    }
    if (phone.replace(/\D/g, "").length < 7) {
      next.phone = "Escribe un número de WhatsApp válido.";
    }
    if (Object.keys(next).length > 0) {
      setFieldError(next);
      const first = (Object.keys(next)[0] as "name" | "phone") ?? "name";
      focusInvalidField(first);
      return;
    }
    setFieldError({});
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/reservas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          notes,
          productId: product.id,
        }),
      });
      const data = (await response.json()) as ReservationResult & {
        error?: string;
      };
      if (!response.ok) {
        throw new Error(data.error ?? "No pudimos crear la reserva.");
      }
      setResult(data);
      setStep(2);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Algo salió mal.");
    } finally {
      setLoading(false);
    }
  }

  async function handleProof() {
    if (!file || !result) return;
    setLoading(true);
    setError(null);
    try {
      const body = new FormData();
      body.set("reservationId", result.reservationId);
      body.set("file", file);
      const response = await fetch("/api/reservas/comprobante", {
        method: "POST",
        body,
      });
      const data = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) {
        throw new Error(data.error ?? "No pudimos enviar el comprobante.");
      }
      setStep(4);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Algo salió mal.");
    } finally {
      setLoading(false);
    }
  }

  if (typeof document === "undefined") return null;

  const isImage = file?.type.startsWith("image/") ?? false;

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-foreground/45 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={`Reservar ${product.name}`}
        tabIndex={-1}
        style={settings.theme ? (themeStyle(settings.theme) as ThemeStyle) : undefined}
        className="animate-float-in flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden overscroll-contain rounded-t-[1.75rem] border border-border bg-surface shadow-2xl outline-none sm:rounded-[1.75rem]"
      >
        {/* Encabezado */}
        <div className="flex items-center justify-between gap-3 border-b border-border/70 px-5 py-4">
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-[0.24em] text-muted">
              Reserva
            </p>
            <p className="truncate font-display text-xl leading-tight text-foreground">
              {product.name}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border bg-background/70 text-muted transition active:scale-95"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>

        {/* Indicador de pasos */}
        {step < 4 ? (
          <ol className="flex items-center gap-2 px-5 pt-4">
            {STEPS.map((item, index) => {
              const active = step === item.id;
              const done = step > item.id;
              return (
                <li key={item.id} className="flex flex-1 items-center gap-2">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold transition ${
                      done
                        ? "bg-primary text-white"
                        : active
                          ? "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] ring-4 ring-primary/20"
                          : "bg-border/60 text-muted"
                    }`}
                  >
                    {done ? (
                      <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden />
                    ) : (
                      item.id
                    )}
                  </span>
                  <span
                    className={`truncate text-[11px] font-medium ${
                      active
                        ? "text-foreground"
                        : done
                          ? "text-foreground/70"
                          : "text-muted"
                    }`}
                  >
                    {item.label}
                  </span>
                  {index < STEPS.length - 1 ? (
                    <span
                      className={`h-px flex-1 ${
                        done ? "bg-primary/40" : "bg-border"
                      }`}
                    />
                  ) : null}
                </li>
              );
            })}
          </ol>
        ) : null}

        {/* Contenido */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5">
          {step === 1 ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3.5">
                <span className="text-sm font-medium text-foreground/80">
                  Total a pagar
                </span>
                <span className="font-display text-2xl font-semibold text-primary">
                  {formatBs(product.price)}
                </span>
              </div>

              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-foreground">
                  Tu nombre
                </span>
                <input
                  ref={nameInputRef}
                  className={`field h-12 rounded-xl text-base ${
                    fieldError.name
                      ? "border-primary bg-rose/30 focus:border-primary"
                      : ""
                  }`}
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    if (fieldError.name)
                      setFieldError((prev) => ({ ...prev, name: undefined }));
                  }}
                  placeholder="¿Cómo te llamas?"
                  autoComplete="name"
                  aria-invalid={Boolean(fieldError.name)}
                  aria-describedby={
                    fieldError.name ? "err-name" : undefined
                  }
                />
                {fieldError.name ? (
                  <span
                    id="err-name"
                    role="alert"
                    className="mt-1 block text-xs font-medium text-primary"
                  >
                    {fieldError.name}
                  </span>
                ) : null}
              </label>

              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-foreground">
                  WhatsApp
                </span>
                <input
                  ref={phoneInputRef}
                  className={`field h-12 rounded-xl text-base ${
                    fieldError.phone
                      ? "border-primary bg-rose/30 focus:border-primary"
                      : ""
                  }`}
                  value={phone}
                  onChange={(event) => {
                    setPhone(event.target.value);
                    if (fieldError.phone)
                      setFieldError((prev) => ({ ...prev, phone: undefined }));
                  }}
                  placeholder="Ej. 71234567"
                  inputMode="tel"
                  autoComplete="tel"
                  aria-invalid={Boolean(fieldError.phone)}
                  aria-describedby={
                    fieldError.phone ? "err-phone" : undefined
                  }
                />
                {fieldError.phone ? (
                  <span
                    id="err-phone"
                    role="alert"
                    className="mt-1 block text-xs font-medium text-primary"
                  >
                    {fieldError.phone}
                  </span>
                ) : (
                  <span className="mt-1 block text-xs text-muted">
                    Te escribiremos aquí para confirmar tu reserva.
                  </span>
                )}
              </label>

              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-foreground">
                  Nota (opcional)
                </span>
                <textarea
                  className="field h-auto min-h-20 rounded-xl py-3 text-base"
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="¿Algo que debamos saber?"
                />
              </label>
            </div>
          ) : null}

          {step === 2 && result ? (
            <div className="space-y-5">
              <div className="rounded-2xl border border-border bg-background/60 px-4 py-4 text-center">
                <p className="text-[10px] uppercase tracking-[0.22em] text-muted">
                  Código de reserva
                </p>
                <p className="mt-1 font-display text-3xl tracking-wide text-foreground">
                  {result.code}
                </p>
                <p className="mt-1.5 text-sm text-muted">
                  Total{" "}
                  <span className="font-semibold text-foreground">
                    {formatBs(result.total)}
                  </span>
                </p>
                <p className="mt-0.5 text-xs text-muted">
                  Guardada por {ttlText(settings.ttlMinutes)}
                </p>
              </div>

              {settings.qrUrl ? (
                <div className="flex flex-col items-center gap-3">
                  <p className="text-sm font-medium text-foreground">
                    Escanea este QR para pagar
                  </p>
                  <div className="rounded-3xl border border-border bg-white p-3 shadow-sm">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={settings.qrUrl}
                      alt="QR para el pago"
                      className="h-56 w-56 object-contain sm:h-64 sm:w-64"
                    />
                  </div>
                  <a
                    href={settings.qrUrl}
                    download
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-surface px-5 text-sm font-semibold text-foreground shadow-sm transition active:scale-[0.98]"
                  >
                    <Download className="h-4 w-4 text-primary" aria-hidden />
                    Descargar QR
                  </a>
                  {settings.paymentInstructions ? (
                    <p className="max-w-xs text-center text-xs leading-relaxed text-muted">
                      {settings.paymentInstructions}
                    </p>
                  ) : null}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-primary/40 bg-primary/5 px-4 py-5 text-center">
                  <QrCode
                    className="mx-auto h-7 w-7 text-primary"
                    aria-hidden
                  />
                  <p className="mt-2 text-sm leading-relaxed text-foreground">
                    {settings.paymentInstructions}
                  </p>
                </div>
              )}

              {error ? (
                <p
                  role="alert"
                  className="rounded-xl border border-primary/20 bg-rose/40 px-3.5 py-2.5 text-sm text-foreground"
                >
                  {error}
                </p>
              ) : null}
            </div>
          ) : null}

          {step === 3 && result ? (
            <div className="space-y-4">
              <div className="space-y-1">
                <h3 className="font-display text-2xl leading-tight text-foreground">
                  Sube la Screenshot del comprobante
                </h3>
                <p className="text-xs text-muted">
                  Te escribiremos por WhatsApp para confirmar tu reserva.
                </p>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={(event) => {
                  handleFileChange(event.target.files?.[0] ?? null);
                  event.target.value = "";
                }}
                className="hidden"
              />

              {!file ? (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex w-full flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-primary/40 bg-primary/5 px-4 py-8 text-center transition active:scale-[0.99]"
                >
                  <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/15 text-primary">
                    <ImageIcon className="h-8 w-8" aria-hidden />
                  </span>
                  <span className="text-base font-semibold text-foreground">
                    Subir foto del comprobante
                  </span>
                  <span className="text-sm text-muted">
                    Elegir imagen de tu galería
                  </span>
                  <span className="text-[11px] text-muted">
                    JPG, PNG, WEBP o PDF · hasta 10 MB
                  </span>
                </button>
              ) : (
                <div className="rounded-2xl border border-border bg-background/60 p-3">
                  <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-border bg-surface">
                    {isImage && preview ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={preview}
                        alt="Vista previa del comprobante"
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-muted">
                        <FileText className="h-8 w-8" aria-hidden />
                        <span className="text-xs">Documento PDF</span>
                      </div>
                    )}
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-white">
                        <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs font-semibold text-foreground">
                          Foto lista
                        </span>
                        <span className="block truncate text-[11px] text-muted">
                          {file.name}
                        </span>
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex h-9 items-center rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-foreground"
                      >
                        Cambiar
                      </button>
                      <button
                        type="button"
                        onClick={clearFile}
                        className="inline-flex h-9 items-center rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-muted"
                      >
                        Quitar
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {error ? (
                <p
                  role="alert"
                  className="rounded-xl border border-primary/20 bg-rose/40 px-3.5 py-2.5 text-sm text-foreground"
                >
                  {error}
                </p>
              ) : null}
            </div>
          ) : null}

          {step === 4 && result ? (
            <div className="flex flex-col items-center gap-4 py-8 text-center">
              <span className="relative flex h-20 w-20 items-center justify-center">
                <span className="animate-success-ring absolute inset-0 rounded-full bg-primary/30" />
                <span className="animate-success-pop relative flex h-20 w-20 items-center justify-center rounded-full bg-primary/15 text-primary">
                  <CheckCircle2 className="h-11 w-11" aria-hidden />
                </span>
              </span>
              <div className="space-y-1.5">
                <p className="font-display text-2xl text-foreground">
                  ¡Recibimos tu comprobante!
                </p>
                <p className="mx-auto max-w-xs text-sm leading-relaxed text-muted">
                  Tu reserva <strong>{result.code}</strong> está en revisión. Te
                  escribiremos por WhatsApp para confirmar el pago.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3.5 py-1.5 text-xs font-semibold text-primary">
                <Check className="h-3.5 w-3.5" aria-hidden />
                Reserva {result.code}
              </span>
            </div>
          ) : null}
        </div>

        {/* Pie con acciones */}
        {step < 4 ? (
          <div className="sticky bottom-0 border-t border-border/70 bg-surface px-5 py-4">
            {step === 1 ? (
              <button
                type="button"
                onClick={handleCreate}
                disabled={loading}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--btn-primary-bg)] px-5 text-base font-semibold text-[var(--btn-primary-fg)] transition active:scale-[0.99] disabled:opacity-60"
              >
                {loading ? (
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
                ) : (
                  <ArrowRight className="h-5 w-5" aria-hidden />
                )}
                Continuar
              </button>
            ) : null}

            {step === 2 ? (
              <button
                type="button"
                onClick={() => setStep(3)}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--btn-primary-bg)] px-5 text-base font-semibold text-[var(--btn-primary-fg)] transition active:scale-[0.99]"
              >
                Ya pagué, enviar comprobante
                <ArrowRight className="h-5 w-5" aria-hidden />
              </button>
            ) : null}

            {step === 3 ? (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-foreground"
                  aria-label="Volver"
                >
                  <ArrowLeft className="h-5 w-5" aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={handleProof}
                  disabled={loading || !file}
                  className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--btn-primary-bg)] px-5 text-base font-semibold text-[var(--btn-primary-fg)] transition active:scale-[0.99] disabled:opacity-60"
                >
                  {loading ? (
                    <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
                  ) : (
                    <Upload className="h-5 w-5" aria-hidden />
                  )}
                  Enviar comprobante
                </button>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="sticky bottom-0 border-t border-border/70 bg-surface px-5 py-4">
            <button
              type="button"
              onClick={onClose}
              className="flex h-12 w-full items-center justify-center rounded-xl bg-[var(--btn-primary-bg)] px-5 text-base font-semibold text-[var(--btn-primary-fg)]"
            >
              Cerrar
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}