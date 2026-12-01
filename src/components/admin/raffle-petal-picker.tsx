"use client";

import { useState } from "react";
import { Check, Sparkles } from "lucide-react";
import {
  BOUTIQUE_PRESETS,
  CHIC_PRESETS,
  LUXURY_PRESETS,
  PETAL_POSITION,
  contrastRatio,
  mixColors,
  withAlpha,
  type BoutiquePreset,
  type StyleCollection,
} from "@/lib/theme-presets";

export type RaffleColors = {
  cardBg: string;
  accent: string;
  availableColor: string;
  reservedColor: string;
  paidColor: string;
};

export function raffleColorsFromPreset(preset: BoutiquePreset): RaffleColors {
  return {
    cardBg: preset.palette.background,
    accent: preset.palette.primary,
    availableColor: "#FFFFFF",
    reservedColor: preset.palette.primarySoft,
    paidColor: preset.palette.primary,
  };
}

const ALL_RAFFLE_PRESETS = [...BOUTIQUE_PRESETS, ...CHIC_PRESETS, ...LUXURY_PRESETS];

export function matchRafflePreset(colors: RaffleColors): string | null {
  const match = ALL_RAFFLE_PRESETS.find((preset) => {
    const derived = raffleColorsFromPreset(preset);
    return (
      derived.cardBg.toLowerCase() === colors.cardBg.toLowerCase() &&
      derived.accent.toLowerCase() === colors.accent.toLowerCase() &&
      derived.reservedColor.toLowerCase() === colors.reservedColor.toLowerCase() &&
      derived.paidColor.toLowerCase() === colors.paidColor.toLowerCase()
    );
  });
  return match?.id ?? null;
}

function collectionOf(id: string | null): StyleCollection {
  if (!id) return "boutique";
  if (LUXURY_PRESETS.some((p) => p.id === id)) return "luxury";
  if (CHIC_PRESETS.some((p) => p.id === id)) return "chic";
  return "boutique";
}

const COLLECTION_LABELS: { id: StyleCollection; label: string }[] = [
  { id: "boutique", label: "Boutique" },
  { id: "chic", label: "Chic" },
  { id: "luxury", label: "Luxury" },
];

export function RafflePetalPicker({
  selectedId,
  onSelect,
}: {
  selectedId: string | null;
  onSelect: (colors: RaffleColors, id: string) => void;
}) {
  const [collection, setCollection] = useState<StyleCollection>(() =>
    collectionOf(selectedId),
  );

  const presets =
    collection === "luxury"
      ? LUXURY_PRESETS
      : collection === "chic"
        ? CHIC_PRESETS
        : BOUTIQUE_PRESETS;

  const selectedPreset = ALL_RAFFLE_PRESETS.find((p) => p.id === selectedId);
  const activePreset = selectedPreset ?? presets[0];

  const selectCollection = (id: StyleCollection) => {
    setCollection(id);
    const list =
      id === "luxury"
        ? LUXURY_PRESETS
        : id === "chic"
          ? CHIC_PRESETS
          : BOUTIQUE_PRESETS;
    const first = list[0];
    onSelect(raffleColorsFromPreset(first), first.id);
  };

  return (
    <div className="mx-auto w-full max-w-[336px]">
      {/* Tabs de colección */}
      <div className="mb-3 flex justify-center gap-1.5">
        {COLLECTION_LABELS.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => selectCollection(c.id)}
            className={`h-8 rounded-full px-3.5 text-xs font-semibold transition active:scale-95 ${
              collection === c.id
                ? "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]"
                : "border border-border bg-surface text-muted"
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Contenedor Roseta: lienzo fluido y siempre centrado (sin recortes en 375px) */}
      <div className="relative mx-auto aspect-square w-full max-w-[336px] select-none">
        {/* Escenario centrado: halo radial y anillo fino (profundidad) */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-0 rounded-full"
          style={{
            background: `radial-gradient(circle at 50% 50%, ${withAlpha(
              activePreset.palette.primary,
              0.16,
            )} 0%, ${withAlpha(activePreset.palette.rose, 0.12)} 42%, transparent 68%)`,
          }}
        />
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-1/2 z-0 h-[86%] w-[86%] -translate-x-1/2 -translate-y-1/2 rounded-full border"
          style={{ borderColor: withAlpha(activePreset.palette.primary, 0.22) }}
        />

        {/* Medallón central informativo con el tono activo */}
        <div
          style={{
            background: `linear-gradient(150deg, ${activePreset.palette.surface} 0%, ${mixColors(
              activePreset.palette.surface,
              activePreset.palette.primarySoft,
              0.55,
            )} 55%, ${activePreset.palette.primarySoft} 100%)`,
            borderColor: activePreset.palette.primary,
            boxShadow: `inset 0 1px 0 rgba(255, 255, 255, 0.38), inset 0 0 0 1px ${withAlpha(
              activePreset.palette.primary,
              0.22,
            )}, 0 0 0 3px ${withAlpha(
              activePreset.palette.primary,
              0.18,
            )}, 0 10px 22px -10px ${withAlpha(
              activePreset.palette.primary,
              0.6,
            )}`,
          }}
          className="absolute left-[37.5%] top-[37.5%] z-10 flex h-[25%] w-[25%] flex-col items-center justify-center rounded-full border-2 p-1 text-center transition-all duration-300"
        >
          <span
            style={{
              backgroundColor: activePreset.palette.primary,
              color:
                contrastRatio("#FFFFFF", activePreset.palette.primary) >= 4.5
                  ? "#FFFFFF"
                  : "#1A1A1A",
            }}
            className="flex h-5 w-5 items-center justify-center rounded-full shadow-sm"
          >
            <Sparkles className="h-3 w-3" aria-hidden />
          </span>
          <span
            style={{ color: activePreset.palette.text }}
            className="mt-1 line-clamp-1 block px-1 font-display text-[11px] font-bold leading-tight"
          >
            {activePreset.shortName}
          </span>
          <span
            style={{ color: activePreset.palette.primary }}
            className="mt-0.5 inline-flex items-center gap-0.5 text-[9px] font-semibold"
          >
            <Check className="h-2.5 w-2.5" aria-hidden />
            Activo
          </span>
        </div>

        {/* Los 8 Pétalos grandes con etiquetas legibles sin cortes */}
        {presets.map((preset, index) => {
          const isSelected = selectedId === preset.id;
          const coords = PETAL_POSITION[index];
          const finish = preset.finish;
          const useLightText = finish
            ? contrastRatio("#FFFFFF", finish.gradientBottom) >= 4.5
            : contrastRatio("#FFFFFF", preset.palette.primary) >= 4.5;
          const labelColor = finish
            ? finish.petalText
            : useLightText
              ? "#FFFFFF"
              : "#1A1A1A";
          const checkColor = finish
            ? finish.iconColor
            : useLightText
              ? preset.palette.primary
              : "#1A1A1A";
          const petalGradient = finish
            ? `linear-gradient(180deg, ${finish.gradientTop} 0%, ${finish.gradientBottom} 100%)`
            : `linear-gradient(150deg, ${
                preset.palette.primary
              } 0%, ${mixColors(
                preset.palette.primary,
                preset.palette.rose,
                0.35,
              )} 52%, ${mixColors(
                preset.palette.primary,
                preset.palette.primarySoft,
                0.6,
              )} 100%)`;
          // Anillo con contraste garantizado: si el primario es casi blanco
          // (Platino/Obsidiana) se oscurece para que el borde sea visible.
          const ringColor = useLightText
            ? preset.palette.primary
            : mixColors(preset.palette.primary, preset.palette.text, 0.55);

          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelect(raffleColorsFromPreset(preset), preset.id)}
              aria-label={`Seleccionar estilo ${preset.name}`}
              aria-pressed={isSelected}
              style={{
                left: `${coords.leftPct + 9.525}%`,
                top: `${coords.topPct + 9.525}%`,
                transform: `translate(-50%, -50%) rotate(${coords.rotation}deg) scale(${
                  isSelected ? 1.1 : 1
                })`,
                borderColor: isSelected
                  ? preset.palette.primary
                  : withAlpha(preset.palette.primary, 0.3),
                boxShadow: isSelected
                  ? `0 0 0 2px ${preset.palette.surface}, 0 0 0 4px ${ringColor}, 0 12px 24px ${withAlpha(
                      preset.palette.primary,
                      0.55,
                    )}`
                  : `0 4px 10px ${withAlpha(preset.palette.primary, 0.18)}`,
              }}
              className="group absolute z-20 flex h-[19.05%] w-[19.05%] touch-manipulation cursor-pointer items-center justify-center rounded-[28px_8px_28px_8px] border-2 shadow-md transition-all duration-200 active:brightness-95"
            >
              {/* Cuerpo del pétalo con degradado cromático y brillo */}
              <div
                style={{
                  background: petalGradient,
                  transform: `rotate(-${coords.rotation}deg)`,
                }}
                className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-[26px_6px_26px_6px] p-1 text-center"
              >
                {/* Brillo glossy sutil arriba a la izquierda */}
                <span
                  aria-hidden
                  className="pointer-events-none absolute -left-1 -top-1 h-5 w-7 -rotate-[18deg] rounded-full bg-white/35 blur-[1.5px]"
                />
                {/* Banda de luz superior (metal/joya) */}
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/30 via-white/10 to-transparent mix-blend-soft-light"
                />
                {/* Velo inferior translúcido para asegurar contraste del texto */}
                <span
                  aria-hidden
                  className={`pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t to-transparent ${
                    useLightText ? "from-black/30" : "from-white/30"
                  }`}
                />
                {finish ? (
                  <span
                    style={{
                      backgroundColor: finish.circleBg,
                      color: finish.iconColor,
                    }}
                    className="relative flex h-4 w-4 items-center justify-center rounded-full shadow-sm"
                  >
                    <Check className="h-2.5 w-2.5 stroke-[3]" aria-hidden />
                  </span>
                ) : isSelected ? (
                  <span
                    style={{ color: checkColor }}
                    className="relative flex h-4 w-4 items-center justify-center rounded-full bg-white/95 shadow-sm"
                  >
                    <Check className="h-2.5 w-2.5 stroke-[3]" aria-hidden />
                  </span>
                ) : (
                  <span
                    style={{
                      backgroundColor: preset.palette.primarySoft,
                    }}
                    className="relative h-3 w-3 rounded-full border border-white/50 shadow-sm"
                    aria-hidden
                  />
                )}
                <span
                  className="relative mt-1 block max-w-[58px] truncate text-[10px] font-bold leading-tight"
                  style={{
                    color: labelColor,
                    textShadow: useLightText
                      ? "0 1px 2px rgba(0, 0, 0, 0.55)"
                      : "0 1px 2px rgba(255, 255, 255, 0.45)",
                  }}
                >
                  {preset.shortName}
                </span>
                {/* Mini tira de 3 puntos identificando el juego de color */}
                <span
                  aria-hidden
                  className="absolute bottom-1 left-1/2 flex -translate-x-1/2 items-center gap-0.5"
                >
                  {finish
                    ? finish.dots.map((dot, dotIndex) => (
                        <span
                          key={dotIndex}
                          className="h-1 w-1 rounded-full"
                          style={{ backgroundColor: dot }}
                        />
                      ))
                    : [
                        preset.palette.primary,
                        preset.palette.rose,
                        preset.palette.primarySoft,
                      ].map((dot, dotIndex) => (
                        <span
                          key={dotIndex}
                          className="h-1 w-1 rounded-full"
                          style={{ backgroundColor: dot }}
                        />
                      ))}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}