"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { X, MessageCircle, Loader2, CheckCircle2, Upload } from "lucide-react";
import { whatsappLink } from "@/lib/whatsapp";
import { formatBs } from "@/lib/format";
import { themeStyle, type ThemeStyle } from "@/lib/settings";
import type { ReserveSettingsInfo } from "./reservation-dialog";

type Step = 1 | 2 | 3 | 4;

type Result = { reservationId: string; code: string; total: number };

export function RaffleReservationModal({
  raffleId,
  title,
  price,
  numbers,
  settings,
  accent = "#D4AF37",
  onClose,
}: {
  raffleId: string;
  title: string;
  price: number;
  numbers: number[];
  settings: ReserveSettingsInfo;
  accent?: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const previewRef = useRef<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    };
  }, [onClose]);

  function handleFile(selected: File | null) {
    setFile(selected);
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    const next =
      selected && selected.type.startsWith("image/")
        ? URL.createObjectURL(selected)
        : null;
    previewRef.current = next;
    setPreview(next);
  }

  async function handleCreate() {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/rifas/reservar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ raffleId, numbers, name, phone }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "No pudimos crear la reserva.");
        return;
      }
      setResult({ reservationId: data.reservationId, code: data.code, total: data.total });
      setStep(2);
    } catch {
      setError("Algo salió mal. Intenta otra vez.");
    } finally {
      setLoading(false);
    }
  }

  async function handleProof() {
    if (!result || !file) {
      setError("Selecciona la imagen del comprobante.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const form = new FormData();
      form.set("reservationId", result.reservationId);
      form.set("file", file);
      const response = await fetch("/api/reservas/comprobante", { method: "POST", body: form });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "No pudimos enviar el comprobante.");
        return;
      }
      setStep(4);
      router.refresh();
    } catch {
      setError("Algo salió mal. Intenta otra vez.");
    } finally {
      setLoading(false);
    }
  }

  if (typeof document === "undefined") return null;

  const waMessage = result
    ? `Hola, ya hice el pago de la rifa "${title}" (reserva ${result.code}, Bs. ${result.total}). Te envío el comprobante.`
    : `Hola, quiero reservar los números ${numbers.join(", ")} de la rifa "${title}" (Bs. ${price} c/u).`;

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-foreground/45 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={settings.theme ? (themeStyle(settings.theme) as ThemeStyle) : undefined}
        className="animate-float-in flex max-h-[92dvh] w-full max-w-md flex-col overflow-y-auto overscroll-contain rounded-t-[1.75rem] border border-border bg-surface shadow-2xl sm:rounded-[1.75rem]">
        <div className="flex items-center justify-between border-b border-border/70 px-4 py-3">
          <p className="text-sm font-semibold text-foreground">
            {step === 4 ? "¡Listo!" : `Reserva · paso ${step} de 3`}
          </p>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="flex h-8 w-8 items-center justify-center rounded-full border border-border text-muted active:scale-95">
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>

        <div className="flex items-center gap-1.5 border-b border-border/70 px-4 py-2">
          {([1, 2, 3] as Step[]).map((s) => (
            <span
              key={s}
              className="flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold"
              style={{
                backgroundColor: step >= s ? accent : "transparent",
                color: step >= s ? "#FFFFFF" : "#8A737D",
                border: step >= s ? "1px solid transparent" : "1px solid #F0DDE4",
              }}
            >
              {s}
              <span className="hidden sm:inline">
                {s === 1 ? "Datos" : s === 2 ? "Pago" : "Comprobante"}
              </span>
            </span>
          ))}
        </div>

        <div className="space-y-3 p-4">
          {step === 1 ? (
            <>
              <p className="text-sm text-muted">
                {numbers.length} número(s) · {formatBs(price)} c/u · Total{" "}
                {formatBs(price * numbers.length)}
              </p>
              <label className="block text-sm text-foreground">
                Tu nombre
                <input value={name} onChange={(e) => setName(e.target.value)} className="field mt-1" placeholder="Nombre y apellido" />
              </label>
              <label className="block text-sm text-foreground">
                WhatsApp
                <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" className="field mt-1" placeholder="Ej. 7xxxxxxxx" />
              </label>
              {error ? <p role="alert" className="text-xs text-[#8a2f4b]">{error}</p> : null}
              <button type="button" onClick={handleCreate} disabled={loading} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-foreground text-base font-semibold text-white disabled:opacity-60">
                {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
                Continuar
              </button>
            </>
          ) : null}

          {step === 2 && result ? (
            <>
              <p className="text-sm text-foreground">
                Reserva <strong className="font-mono">{result.code}</strong> · Bs. {result.total}
              </p>
              {settings.qrUrl ? (
                <div className="flex justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={settings.qrUrl} alt="QR de pago" className="h-40 w-40 rounded-xl border border-border" />
                </div>
              ) : (
                <p className="rounded-xl bg-background/70 p-3 text-sm text-muted">{settings.paymentInstructions}</p>
              )}
              <a href={whatsappLink(settings.whatsapp, waMessage)} target="_blank" rel="noopener noreferrer" className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#25D366] text-sm font-semibold text-white">
                <MessageCircle className="h-4 w-4" aria-hidden />
                Enviar por WhatsApp
              </a>
              {error ? <p role="alert" className="text-xs text-[#8a2f4b]">{error}</p> : null}
              <button type="button" onClick={() => setStep(3)} className="flex h-12 w-full items-center justify-center rounded-xl bg-foreground text-base font-semibold text-white">
                Ya pagué, enviar comprobante
              </button>
            </>
          ) : null}

          {step === 3 && result ? (
            <>
              <label className="block text-sm text-foreground">
                Comprobante (JPG/PNG/WEBP/PDF, máx 10 MB)
                <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(e) => handleFile(e.target.files?.[0] ?? null)} className="field mt-1" />
              </label>
              {preview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={preview} alt="Vista previa" className="max-h-56 w-full rounded-xl border border-border object-contain" />
              ) : null}
              {error ? <p role="alert" className="text-xs text-[#8a2f4b]">{error}</p> : null}
              <button type="button" onClick={handleProof} disabled={loading} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#D4AF37] text-base font-semibold text-white disabled:opacity-60">
                {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Upload className="h-4 w-4" aria-hidden />}
                Enviar comprobante
              </button>
            </>
          ) : null}

          {step === 4 && result ? (
            <div className="py-4 text-center">
              <CheckCircle2 className="mx-auto h-8 w-8 text-[#1f7a45]" aria-hidden />
              <p className="mt-2 text-base font-semibold text-foreground">¡Recibimos tu comprobante!</p>
              <p className="text-sm text-muted">Reserva {result.code}. Te contactaremos para confirmar.</p>
              <button type="button" onClick={onClose} className="mt-4 h-11 w-full rounded-xl bg-foreground text-sm font-semibold text-white">
                Cerrar
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>,
    document.body,
  );
}