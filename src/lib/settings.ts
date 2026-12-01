import { cache } from "react";
import type { CSSProperties } from "react";
import { createPublicClient } from "@/lib/supabase/public";
import { contrastRatio } from "@/lib/theme-presets";
import { resolveLandingMedia, type ResolvedLandingMedia } from "@/lib/landing-media";
import type { Json, ThemeConfig } from "@/types/database.types";

export const DEFAULT_WHATSAPP = "59173960932";

export const DEFAULT_THEME: Required<ThemeConfig> = {
  background: "#FFF8FA",
  surface: "#FFFFFF",
  primary: "#D4AF37",
  primarySoft: "#F3E3B3",
  rose: "#F7D6E0",
  text: "#3B2B33",
  muted: "#8A737D",
  border: "#F0DDE4",
};

// Anuncio superior (franja/marquee). Se guarda dentro de theme_config
// (jsonb existente) para no requerir migraciones.
export const DEFAULT_TICKER_TEXT =
  "Belleza que se siente · Perfumería y aromas · Atención personalizada por WhatsApp · Nueva colección disponible · Reserva fácil y paga por QR · Tu ritual empieza aquí, WePink";

type StoredTheme = ThemeConfig & {
  tickerText?: unknown;
  tickerEnabled?: unknown;
  landingMedia?: unknown;
};

export type StoreSettings = {
  storeName: string;
  tagline: string;
  whatsapp: string;
  instagram: string | null;
  logoUrl: string | null;
  qrUrl: string | null;
  paymentInstructions: string;
  currency: string;
  timezone: string;
  ttlMinutes: number;
  theme: Required<ThemeConfig>;
  tickerText: string;
  tickerEnabled: boolean;
  landingMedia: ResolvedLandingMedia;
};

const FALLBACK: StoreSettings = {
  storeName: "WePink",
  tagline: "Belleza, cuidado y bienestar con amor",
  whatsapp: DEFAULT_WHATSAPP,
  instagram: null,
  logoUrl: null,
  qrUrl: null,
  paymentInstructions:
    "Escanea el QR, paga el total y envíanos la foto de tu comprobante.",
  currency: "Bs.",
  timezone: "America/La_Paz",
  ttlMinutes: 120,
  theme: DEFAULT_THEME,
  tickerText: DEFAULT_TICKER_TEXT,
  tickerEnabled: true,
  landingMedia: resolveLandingMedia(null),
};

function safeColor(value: Json | undefined, fallback: string): string {
  if (typeof value === "string" && /^#[0-9a-f]{3,8}$/i.test(value.trim())) {
    return value.trim();
  }
  return fallback;
}

function safeWhatsapp(value: string | null | undefined): string {
  const phone = value?.trim();
  if (!phone) return DEFAULT_WHATSAPP;
  if (phone === "59170000000" || phone === "+59170000000") {
    return DEFAULT_WHATSAPP;
  }
  return phone;
}

export const getStoreSettings = cache(async (): Promise<StoreSettings> => {
  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("store_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();

    if (error || !data) return FALLBACK;

    const rawTheme = (data.theme_config ?? {}) as StoredTheme;

    return {
      storeName: data.store_name?.trim() || FALLBACK.storeName,
      tagline: data.tagline?.trim() || FALLBACK.tagline,
      whatsapp: safeWhatsapp(data.whatsapp),
      instagram: data.instagram?.trim() || null,
      logoUrl: data.logo_url?.trim() || null,
      qrUrl: data.qr_image_url?.trim() || null,
      paymentInstructions:
        data.payment_instructions?.trim() || FALLBACK.paymentInstructions,
      currency: data.currency?.trim() || FALLBACK.currency,
      timezone: data.timezone?.trim() || FALLBACK.timezone,
      ttlMinutes: data.reservation_ttl_minutes || FALLBACK.ttlMinutes,
      theme: {
        background: safeColor(rawTheme.background, DEFAULT_THEME.background),
        surface: safeColor(rawTheme.surface, DEFAULT_THEME.surface),
        primary: safeColor(rawTheme.primary, DEFAULT_THEME.primary),
        primarySoft: safeColor(rawTheme.primarySoft, DEFAULT_THEME.primarySoft),
        rose: safeColor(rawTheme.rose, DEFAULT_THEME.rose),
        text: safeColor(rawTheme.text, DEFAULT_THEME.text),
        muted: safeColor(rawTheme.muted, DEFAULT_THEME.muted),
        border: safeColor(rawTheme.border, DEFAULT_THEME.border),
      },
      tickerText:
        typeof rawTheme.tickerText === "string" &&
        rawTheme.tickerText.trim().length > 0
          ? rawTheme.tickerText.trim()
          : DEFAULT_TICKER_TEXT,
      tickerEnabled:
        typeof rawTheme.tickerEnabled === "boolean"
          ? rawTheme.tickerEnabled
          : true,
      landingMedia: resolveLandingMedia(
        rawTheme.landingMedia as Record<string, unknown> | null | undefined,
      ),
    };
  } catch {
    // Si falta configurar Supabase, la tienda muestra el tema base.
    return FALLBACK;
  }
});

export type ThemeStyle = CSSProperties & Record<`--${string}`, string>;

export function themeStyle(theme: Required<ThemeConfig>): ThemeStyle {
  return {
    "--background": theme.background,
    "--surface": theme.surface,
    "--primary": theme.primary,
    "--primary-soft": theme.primarySoft,
    "--rose": theme.rose,
    "--foreground": theme.text,
    "--muted": theme.muted,
    "--border": theme.border,
    "--on-primary":
      contrastRatio("#FFFFFF", theme.primary) >= 4.5 ? "#FFFFFF" : "#1A1A1A",
    // Botones de acción primaria y pills seleccionadas: par con contraste
    // garantizado en cualquier paleta. El fondo es el color principal de
    // texto y el texto se elige según su luminancia.
    "--btn-primary-bg": theme.text,
    "--btn-primary-fg":
      contrastRatio("#FFFFFF", theme.text) >= 4.5 ? "#FFFFFF" : "#1A1A1A",
  };
}

export function ttlLabel(minutes: number): string {
  if (minutes < 60) return `${minutes} minutos`;
  const hours = Math.round((minutes / 60) * 10) / 10;
  return hours === 1 ? "1 hora" : `${hours} horas`;
}
