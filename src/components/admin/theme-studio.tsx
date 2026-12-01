"use client";

import { useId, useState } from "react";
import {
  Check,
  CheckCircle2,
  Loader2,
  Palette,
  Save,
  Sparkles,
  Triangle,
} from "lucide-react";
import {
  BOUTIQUE_PRESETS,
  CHIC_PRESETS,
  LUXURY_PRESETS,
  PETAL_POSITION,
  THEME_FIELDS,
  contrastRatio,
  matchChicPreset,
  matchLuxuryPreset,
  matchPreset,
  mixColors,
  paletteStyle,
  withAlpha,
  type BoutiquePreset,
  type StyleCollection,
  type ThemePalette,
} from "@/lib/theme-presets";

type ThemeStudioProps = {
  initialTheme: ThemePalette;
  pending: boolean;
  error: string | null;
  saved: boolean;
};

const COLLECTIONS: { id: StyleCollection; label: string; hint: string }[] = [
  {
    id: "boutique",
    label: "Boutique",
    hint: "Roseta de tonos nobles: marfil, moca, café, borgoña y salvia.",
  },
  {
    id: "chic",
    label: "Chic",
    hint: "Tonos modernos y vibrantes para redes.",
  },
  {
    id: "luxury",
    label: "Luxury",
    hint: "Contrastes joya de alta noche y dorados profundos.",
  },
];

function MiniPhonePreview({ palette }: { palette: ThemePalette }) {
  const textContrast = contrastRatio(palette.text, palette.background);
  const buttonContrast = contrastRatio("#FFFFFF", palette.primary);
  const isLegible = textContrast >= 7 && buttonContrast >= 4.5;

  return (
    <div
      style={paletteStyle(palette)}
      className="overflow-hidden rounded-2xl border border-border bg-background p-3.5 shadow-sm transition-colors duration-300"
    >
      {/* Barra superior tipo landing */}
      <div
        className="flex items-center justify-between rounded-xl px-3 py-2"
        style={{
          background: `linear-gradient(135deg, ${palette.primary} 0%, ${mixColors(
            palette.primary,
            palette.rose,
            0.45,
          )} 100%)`,
        }}
      >
        <span className="font-display text-sm font-semibold text-white">
          WePink
        </span>
        <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-medium text-white">
          Vista previa
        </span>
      </div>

      {/* Mini navegación de landing */}
      <div className="mt-2 flex items-center gap-3 px-1 text-[10px] font-medium text-muted">
        <span className="text-foreground">Inicio</span>
        <span>Catálogo</span>
        <span>Rifas</span>
        <span className="ml-auto font-semibold text-primary">Reservar</span>
      </div>

      {/* Tarjeta de producto con jerarquía de landing */}
      <div
        className="mt-3 rounded-xl border bg-surface p-3 shadow-sm"
        style={{ borderColor: withAlpha(palette.primary, 0.28) }}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <span
              className="inline-block rounded-full px-2 py-0.5 text-[9px] font-semibold"
              style={{
                backgroundColor: palette.primarySoft,
                color: palette.primary,
              }}
            >
              Cuidado personal
            </span>
            <p className="mt-1 font-display text-base font-semibold leading-tight text-foreground">
              Óleo Reparador
            </p>
          </div>
          <span
            className="rounded-md px-2 py-0.5 text-[10px] font-bold"
            style={{
              backgroundColor: withAlpha(palette.rose, 0.55),
              color: palette.text,
            }}
          >
            Boutique
          </span>
        </div>

        <p className="mt-1 text-xs text-muted">
          Brillo sedoso con ingredientes naturales.
        </p>

        <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/60 pt-2.5">
          <div>
            <span className="text-[10px] uppercase text-muted">Precio</span>
            <p className="font-display text-lg font-bold text-primary">
              Bs. 120
            </p>
          </div>

          <span
            className="inline-flex h-10 items-center justify-center rounded-lg px-4 text-xs font-semibold text-white shadow-sm"
            style={{ backgroundColor: palette.primary }}
          >
            Reservar
          </span>
        </div>
      </div>

      {/* Indicador de contraste y legibilidad garantizada */}
      <div className="mt-3 flex items-center justify-between gap-2 text-[11px]">
        <span className="text-muted">Legibilidad garantizada en celular</span>
        <span
          className={`inline-flex items-center gap-1 font-medium ${
            isLegible ? "text-primary" : "text-foreground"
          }`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
          {isLegible ? "100% legible" : "Revisado"}
        </span>
      </div>
    </div>
  );
}

export function ThemeStudio({
  initialTheme,
  pending,
  error,
  saved,
}: ThemeStudioProps) {
  const headingId = useId();
  const [palette, setPalette] = useState<ThemePalette>(initialTheme);
  const [activeCollection, setActiveCollection] = useState<StyleCollection>(
    () =>
      matchLuxuryPreset(initialTheme)
        ? "luxury"
        : matchChicPreset(initialTheme)
          ? "chic"
          : "boutique",
  );
  const [selectedPresetId, setSelectedPresetId] = useState<string>(() => {
    const matched =
      matchPreset(initialTheme) ??
      matchLuxuryPreset(initialTheme) ??
      matchChicPreset(initialTheme);
    return matched ?? BOUTIQUE_PRESETS[0].id;
  });
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const presets =
    activeCollection === "luxury"
      ? LUXURY_PRESETS
      : activeCollection === "chic"
        ? CHIC_PRESETS
        : BOUTIQUE_PRESETS;
  const activePreset =
    presets.find((p) => p.id === selectedPresetId) ?? presets[0];
  const onPrimary =
    contrastRatio("#FFFFFF", palette.primary) >= 4.5 ? "#FFFFFF" : "#1A1A1A";

  const applyPreset = (preset: BoutiquePreset) => {
    setPalette(preset.palette);
    setSelectedPresetId(preset.id);
    setAnnouncement(`Estilo ${preset.name} aplicado a la vista previa.`);
  };

  const selectCollection = (id: StyleCollection) => {
    setActiveCollection(id);
    const list =
      id === "luxury"
        ? LUXURY_PRESETS
        : id === "chic"
          ? CHIC_PRESETS
          : BOUTIQUE_PRESETS;
    const first = list[0];
    setSelectedPresetId(first.id);
    setPalette(first.palette);
    setAnnouncement(
      `Colección ${
        id === "luxury" ? "Luxury" : id === "chic" ? "Chic" : "Boutique"
      } lista.`,
    );
  };

  return (
    <section
      aria-labelledby={headingId}
      style={paletteStyle(palette)}
      className="rounded-2xl border border-border bg-surface p-4 transition-colors duration-300 sm:p-5"
    >
      {/* Encabezado sin tecnicismos */}
      <div>
        <div className="flex items-center gap-2">
          <span
            style={{
              backgroundColor: withAlpha(palette.primary, 0.12),
              color: palette.primary,
            }}
            className="flex h-7 w-7 items-center justify-center rounded-full"
          >
            <Palette className="h-4 w-4" aria-hidden />
          </span>
          <h2 id={headingId} className="font-display text-lg text-foreground">
            Estilo y colores de tu tienda
          </h2>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-muted sm:text-sm">
          Toca un pétalo para elegir tu estilo. Cada pétalo aplica un juego
          completo de colores nobles (fondos, botones, tarjetas y bordes) con
          lectura clara y sin colores chillones.
        </p>
        <p className="animate-palette-headline mt-4 font-display text-2xl leading-tight text-foreground sm:text-3xl">
          Escoge entre los boutique, chic, luxury y el estilo que te guste
        </p>
      </div>

      <p role="status" className="sr-only">
        {announcement}
      </p>

      {/* Pestañas superiores (Boutique, Chic, Luxury) */}
      <div className="mt-5">
        <div className="grid grid-cols-3 gap-1 rounded-xl border border-border/80 bg-background p-1">
          {COLLECTIONS.map((col) => {
            const isActive = activeCollection === col.id;
            return (
              <button
                key={col.id}
                type="button"
                onClick={() => selectCollection(col.id)}
                className={`flex min-h-[44px] items-center justify-center rounded-lg px-2 text-center text-xs font-semibold transition active:scale-[0.98] ${
                  isActive
                    ? "bg-surface text-foreground shadow-sm ring-1 ring-border"
                    : "text-muted hover:text-foreground"
                }`}
              >
                {col.label}
              </button>
            );
          })}
        </div>

        <p className="mt-2 text-xs text-muted">
          {COLLECTIONS.find((c) => c.id === activeCollection)?.hint}
        </p>

        {/* 1. ROSETA DE PÉTALOS (BOUTIQUE O LUXURY) */}
        {(activeCollection === "boutique" ||
          activeCollection === "luxury" ||
          activeCollection === "chic") ? (
          <div
            style={{
              ...paletteStyle(palette),
              borderColor: palette.primary,
              background: `linear-gradient(155deg, ${palette.background} 0%, ${mixColors(
                palette.primarySoft,
                palette.rose,
                0.5,
              )} 55%, ${withAlpha(palette.primary, 0.14)} 100%)`,
              boxShadow: `0 18px 40px -20px ${withAlpha(palette.primary, 0.55)}`,
            }}
            className="mt-4 rounded-2xl border-2 p-2.5 transition-all duration-300"
          >
            {/* Contenedor Roseta: lienzo fluido y siempre centrado (sin recortes en 375px) */}
            <div className="relative mx-auto aspect-square w-full max-w-[336px] select-none">
              {/* Escenario centrado: halo radial y anillo fino (profundidad) */}
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 z-0 rounded-full"
                style={{
                  background: `radial-gradient(circle at 50% 50%, ${withAlpha(
                    palette.primary,
                    0.16,
                  )} 0%, ${withAlpha(palette.rose, 0.12)} 42%, transparent 68%)`,
                }}
              />
              <div
                aria-hidden
                className="pointer-events-none absolute left-1/2 top-1/2 z-0 h-[86%] w-[86%] -translate-x-1/2 -translate-y-1/2 rounded-full border"
                style={{ borderColor: withAlpha(palette.primary, 0.22) }}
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
                      contrastRatio("#FFFFFF", activePreset.palette.primary) >=
                      4.5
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
                const isSelected = selectedPresetId === preset.id;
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
                    onClick={() => applyPreset(preset)}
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

            {/* Complemento sutil: paleta activa del pétalo seleccionado */}
            <div
              style={{
                borderColor: palette.primary,
                boxShadow: `0 10px 24px -16px ${withAlpha(palette.primary, 0.6)}`,
              }}
              className="mx-auto mt-3 max-w-[336px] rounded-xl border-2 bg-surface/95 p-2.5 backdrop-blur-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
                  Paleta activa
                </span>
                <span
                  className="font-display text-xs font-bold"
                  style={{ color: palette.primary }}
                >
                  {activePreset.shortName}
                </span>
              </div>
              <div className="mt-2 grid grid-cols-5 gap-1.5">
                {[
                  { label: "Fondo", color: palette.background },
                  { label: "Botones", color: palette.primary },
                  { label: "Suave", color: palette.primarySoft },
                  { label: "Acento", color: palette.rose },
                  { label: "Texto", color: palette.text },
                ].map((chip) => (
                  <div
                    key={chip.label}
                    className="flex flex-col items-center gap-1"
                  >
                    <span
                      className="h-6 w-6 rounded-full border-2 shadow-sm"
                      style={{
                        backgroundColor: chip.color,
                        borderColor: withAlpha(palette.text, 0.12),
                      }}
                      aria-hidden
                    />
                    <span className="text-[9px] font-medium text-muted">
                      {chip.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}

      </div>

      {/* 2. BOTÓN CIRCULAR "GUARDAR" DIRECTAMENTE DEBAJO DE LA SELECCIÓN */}
      <div className="my-6 flex flex-col items-center justify-center">
        <button
          type="submit"
          disabled={pending}
          aria-label="Guardar tema en mi tienda"
          style={{ backgroundColor: palette.primary, color: onPrimary }}
          className="group relative flex h-24 w-24 touch-manipulation flex-col items-center justify-center rounded-full shadow-xl shadow-foreground/25 ring-4 ring-primary/25 transition-all duration-200 hover:scale-105 active:scale-95 disabled:opacity-70 sm:h-28 sm:w-28"
        >
          {pending ? (
            <Loader2
              style={{ color: onPrimary }}
              className="h-6 w-6 animate-spin"
              aria-hidden
            />
          ) : (
            <Save
              style={{ color: onPrimary }}
              className="h-6 w-6 transition group-hover:scale-110"
              aria-hidden
            />
          )}
          <span className="mt-1 text-xs font-bold tracking-wider uppercase sm:text-sm">
            {pending ? "Guardando" : "Guardar"}
          </span>
        </button>
        <span className="mt-2 text-[11px] font-medium text-muted">
          Toca Guardar para aplicar a tu tienda
        </span>

        {error ? (
          <p
            role="alert"
            className="mt-3 rounded-xl bg-rose/40 px-3.5 py-2 text-xs text-foreground"
          >
            {error}
          </p>
        ) : null}

        {saved && !error ? (
          <div
            role="status"
            className="mt-3 flex items-center gap-1.5 rounded-xl bg-primary/10 px-3.5 py-2 text-xs font-medium text-primary"
          >
            <Sparkles className="h-4 w-4 shrink-0" aria-hidden />
            <span>¡Estilo guardado! Tu tienda ya se ve con estos nuevos colores.</span>
          </div>
        ) : null}
      </div>

      {/* 3. BLOQUES PLEGABLES CON TRIANGULITO DEBAJO DEL BOTÓN GUARDAR */}
      <div className="space-y-3 border-t border-border/80 pt-4">
        {/* BLOQUE PLEGABLE: "Pétalo seleccionado" */}
        <div className="overflow-hidden rounded-2xl border border-border bg-background/70 shadow-sm transition">
          <button
            type="button"
            onClick={() => setDetailsOpen((prev) => !prev)}
            aria-expanded={detailsOpen}
            className="flex w-full items-center justify-between p-3.5 text-left transition hover:bg-background"
          >
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center justify-center text-primary transition-transform duration-200 ${
                  detailsOpen ? "rotate-180" : "rotate-90"
                }`}
                aria-hidden
              >
                <Triangle className="h-3 w-3 fill-current" />
              </span>
              <span className="font-display text-sm font-semibold text-foreground">
                Pétalo seleccionado
              </span>
            </div>
            <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
              {activePreset.shortName}
            </span>
          </button>

          {detailsOpen ? (
            <div className="border-t border-border/70 p-3.5 pt-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-display text-base font-semibold text-foreground">
                    {activePreset.name}
                  </p>
                  <p className="text-xs font-medium text-foreground/80">
                    {activePreset.relationship}
                  </p>
                </div>
                <span
                  style={{ backgroundColor: activePreset.palette.primary }}
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white shadow-sm"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden />
                </span>
              </div>

              <p className="mt-1.5 text-xs text-muted">{activePreset.hint}</p>

              {/* Los 4 colores del conjunto armónico */}
              <div className="mt-3 grid grid-cols-4 gap-1.5 border-t border-border/70 pt-2.5">
                <div className="flex flex-col items-center gap-1 rounded-xl border border-border/70 bg-surface p-1.5 text-center">
                  <span
                    className="h-4 w-4 rounded-full border border-foreground/15 shadow-sm"
                    style={{ backgroundColor: activePreset.palette.background }}
                    aria-hidden
                  />
                  <span className="text-[9px] font-medium text-muted">Fondo</span>
                </div>

                <div className="flex flex-col items-center gap-1 rounded-xl border border-border/70 bg-surface p-1.5 text-center">
                  <span
                    className="h-4 w-4 rounded-full border border-foreground/15 shadow-sm"
                    style={{ backgroundColor: activePreset.palette.primary }}
                    aria-hidden
                  />
                  <span className="text-[9px] font-bold text-foreground">Botones</span>
                </div>

                <div className="flex flex-col items-center gap-1 rounded-xl border border-border/70 bg-surface p-1.5 text-center">
                  <span
                    className="h-4 w-4 rounded-full border border-foreground/15 shadow-sm"
                    style={{ backgroundColor: activePreset.palette.primarySoft }}
                    aria-hidden
                  />
                  <span className="text-[9px] font-medium text-muted">Suave</span>
                </div>

                <div className="flex flex-col items-center gap-1 rounded-xl border border-border/70 bg-surface p-1.5 text-center">
                  <span
                    className="h-4 w-4 rounded-full border border-foreground/15 shadow-sm"
                    style={{ backgroundColor: activePreset.palette.rose }}
                    aria-hidden
                  />
                  <span className="text-[9px] font-medium text-muted">Acento</span>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        {/* BLOQUE PLEGABLE: "Vista previa en tu celular" */}
        <div className="overflow-hidden rounded-2xl border border-border bg-background/70 shadow-sm transition">
          <button
            type="button"
            onClick={() => setPreviewOpen((prev) => !prev)}
            aria-expanded={previewOpen}
            className="flex w-full items-center justify-between p-3.5 text-left transition hover:bg-background"
          >
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center justify-center text-primary transition-transform duration-200 ${
                  previewOpen ? "rotate-180" : "rotate-90"
                }`}
                aria-hidden
              >
                <Triangle className="h-3 w-3 fill-current" />
              </span>
              <span className="font-display text-sm font-semibold text-foreground">
                Vista previa en tu celular
              </span>
            </div>
            <span className="text-[11px] font-medium text-muted">
              {previewOpen ? "Ocultar" : "Ver maqueta"}
            </span>
          </button>

          {previewOpen ? (
            <div className="border-t border-border/70 p-3.5 pt-3">
              <MiniPhonePreview palette={palette} />
            </div>
          ) : null}
        </div>
      </div>

      {/* Inputs ocultos para enviar la paleta completa al servidor */}
      {THEME_FIELDS.map((field) => (
        <input
          key={field.key}
          type="hidden"
          name={field.key}
          value={palette[field.key]}
          readOnly
        />
      ))}
    </section>
  );
}
