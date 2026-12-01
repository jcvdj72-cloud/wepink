"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { Crown, Sparkles, X } from "lucide-react";

export type CelebrationWinner = { number: number; name?: string | null };

const CONFETTI_COLORS = [
  "#D4AF37",
  "#F7D6E0",
  "#963255",
  "#285C42",
  "#FFF8FA",
  "#E8B4C8",
];

const CONFETTI = Array.from({ length: 48 }, (_, index) => ({
  left: (index * 23 + 5) % 100,
  delay: (index % 12) * 0.12,
  duration: 2.4 + (index % 7) * 0.28,
  color: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
  size: 6 + (index % 5) * 2,
  round: index % 3 === 0,
}));

const SPARKS = [
  { left: "6%", top: "16%", delay: 0 },
  { left: "88%", top: "20%", delay: 0.25 },
  { left: "12%", top: "78%", delay: 0.45 },
  { left: "84%", top: "74%", delay: 0.15 },
  { left: "48%", top: "2%", delay: 0.35 },
  { left: "50%", top: "94%", delay: 0.55 },
  { left: "2%", top: "48%", delay: 0.65 },
  { left: "94%", top: "50%", delay: 0.05 },
];

export function WinnerCelebration({
  winners,
  title,
  onClose,
  onAdvance,
  indicator,
  autoAdvanceMs,
}: {
  winners: CelebrationWinner[];
  title: string;
  onClose: () => void;
  onAdvance?: () => void;
  indicator?: string;
  autoAdvanceMs?: number;
}) {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  useEffect(() => {
    if (!onAdvance || !autoAdvanceMs) return;
    const id = window.setTimeout(onAdvance, autoAdvanceMs);
    return () => window.clearTimeout(id);
  }, [onAdvance, autoAdvanceMs]);

  if (typeof document === "undefined") return null;

  const multiple = winners.length > 1;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Ganadores de ${title}`}
      onClick={onAdvance}
      className="fixed inset-0 z-[90] overflow-hidden bg-[radial-gradient(circle_at_50%_0%,#5a3a4a_0%,#2b1f26_55%,#140f12_100%)]"
    >
      <div className="pointer-events-none absolute -left-24 top-10 h-64 w-64 rounded-full bg-[#D4AF37]/20 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 bottom-0 h-72 w-72 rounded-full bg-[#963255]/30 blur-3xl" />

      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {CONFETTI.map((piece, index) => (
          <span
            key={index}
            className={`animate-confetti absolute top-[-12%] block ${
              piece.round ? "rounded-full" : "rounded-sm"
            }`}
            style={{
              left: `${piece.left}%`,
              width: `${piece.size}px`,
              height: `${piece.size * (piece.round ? 1 : 1.6)}px`,
              backgroundColor: piece.color,
              animationDelay: `${piece.delay}s`,
              animationDuration: `${piece.duration}s`,
            }}
          />
        ))}
      </div>

      <div className="relative flex h-full flex-col">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-[0.3em] text-white/60">
              Resultado
            </p>
            <p className="truncate font-display text-lg text-white">{title}</p>
          </div>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onClose();
            }}
            aria-label="Cerrar celebración"
            className="flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-white/15 px-4 text-sm font-semibold text-white transition active:scale-95"
          >
            <X className="h-4 w-4" aria-hidden />
            Cerrar
          </button>
        </div>

        {indicator ? (
          <div className="pointer-events-none absolute left-1/2 top-16 z-20 -translate-x-1/2">
            <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur">
              {indicator}
            </span>
          </div>
        ) : null}

        <div className="relative flex flex-1 flex-col items-center justify-center gap-4 overflow-y-auto px-5 py-5">
          <div className="animate-winner-rays pointer-events-none absolute left-1/2 top-1/2 h-[36rem] w-[36rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[conic-gradient(from_0deg,rgba(212,175,55,0.18),transparent_20%,rgba(247,214,224,0.16)_40%,transparent_60%,rgba(150,50,85,0.18)_80%,transparent)] opacity-40 blur-2xl" />
          <span className="animate-winner-glow animate-winner-float flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-[#F7D6E0] via-[#D4AF37] to-[#b8860b] text-4xl shadow-[0_18px_50px_-12px_rgba(212,175,55,0.65)]">
            🏆
          </span>

          <div className="text-center">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.24em] text-[#F7D6E0]">
              <Sparkles className="h-3 w-3" aria-hidden />
              {multiple ? "Ganadores" : "Ganadora"}
            </p>
            <p className="mt-2 font-display text-3xl leading-tight text-white drop-shadow">
              {multiple ? "¡Tenemos ganadores!" : "¡Tenemos ganadora!"}
            </p>
          </div>

          {winners.map((winner, index) => (
            <div
              key={`${winner.number}-${index}`}
              className="animate-winner-spring relative w-full max-w-sm"
              style={{ animationDelay: `${index * 0.14}s` }}
            >
              <span className="animate-winner-halo pointer-events-none absolute inset-0 rounded-[2.4rem] bg-[#D4AF37]/30 blur-2xl" />
              {SPARKS.map((spark, sparkIndex) => (
                <span
                  key={sparkIndex}
                  className="animate-twinkle pointer-events-none absolute h-2 w-2 rounded-full bg-[#FFF8FA] shadow-[0_0_10px_2px_rgba(255,248,250,0.8)]"
                  style={{
                    left: spark.left,
                    top: spark.top,
                    animationDelay: `${spark.delay}s`,
                  }}
                />
              ))}

              <div className="relative rounded-[2.2rem] bg-gradient-to-br from-[#D4AF37] via-[#F7D6E0] to-[#963255] p-[2px] shadow-2xl">
                <div className="relative overflow-hidden rounded-[2.1rem] bg-[#2b1f26]/90 px-6 py-5 text-center backdrop-blur">
                  <span className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-white/15 to-transparent" />
                  <span className="animate-winner-shine pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
                  <span className="relative inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#2b1f26]">
                    <Crown className="h-3 w-3" aria-hidden />
                    Número ganador
                  </span>
                  <span className="relative mt-2 block bg-gradient-to-b from-white via-[#FFF8FA] to-[#F7D6E0] bg-clip-text font-display text-[clamp(4rem,20vw,7rem)] leading-none text-transparent drop-shadow">
                    {winner.number}
                  </span>
                  {winner.name ? (
                    <span className="relative mt-2 line-clamp-2 block text-[clamp(1.1rem,5vw,1.6rem)] font-semibold text-[#F7D6E0]">
                      {winner.name}
                    </span>
                  ) : null}
                </div>
              </div>
            </div>
          ))}

          <p className="mt-1 text-center text-xs text-white/60">
            {onAdvance
              ? "Toca la pantalla para continuar."
              : "Toca “Cerrar” para volver a la rifa."}
          </p>
        </div>
      </div>
    </div>,
    document.body,
  );
}