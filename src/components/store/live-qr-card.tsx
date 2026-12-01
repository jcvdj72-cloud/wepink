"use client";

import { QrCode } from "lucide-react";

export function LiveQrCard({
  qrDataUrl,
  catalogUrl,
  accent,
}: {
  qrDataUrl: string | null;
  catalogUrl: string;
  accent: string;
}) {
  return (
    <div
      className="glass flex items-center gap-2.5 rounded-2xl p-2 pr-3"
      style={{ borderColor: `color-mix(in srgb, ${accent} 45%, var(--border))` }}
    >
      <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-1 sm:h-20 sm:w-20">
        {qrDataUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={qrDataUrl}
            alt="Código QR del catálogo"
            className="h-full w-full object-contain"
          />
        ) : (
          <QrCode className="h-8 w-8 text-foreground/40" aria-hidden />
        )}
      </div>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold leading-tight text-foreground">
          Escanea para ver
          <br />
          el catálogo
        </p>
        {qrDataUrl ? null : (
          <a
            href={catalogUrl}
            className="mt-0.5 block truncate text-[10px] font-medium text-primary underline"
          >
            Abrir catálogo
          </a>
        )}
      </div>
    </div>
  );
}