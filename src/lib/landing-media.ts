/**
 * Todos los medios de la landing editorial en un solo lugar.
 *
 * Para publicar una foto o un video real basta con cambiar `null`
 * por la ruta o URL del archivo. Ejemplo:
 *
 *   heroImage: "/landing/hero.jpg",
 *   video1: "https://.../video-vertical.mp4",
 *
 * Mientras el valor sea `null`, la landing muestra un placeholder
 * estilizado con la etiqueta y las medidas sugeridas.
 */
export const LANDING_MEDIA = {
  heroImage: null,
  introImage: null,
  /**
   * Video vertical 9:16 del bloque de fusión. Las dos mitades
   * (superior e inferior) salen de este mismo archivo.
   */
  video1: null,
  /**
   * Primer frame del video 1. Se usa como póster mientras carga
   * y como fondo desenfocado detrás de las dos mitades.
   */
  video1Poster: null,
  /**
   * Video final opcional. Si se deja en `null`, al unirse las dos
   * mitades el 9:16 sigue reproduciendo y no se muestra nada más.
   */
  video3: null,
  mediaFeature: null,
  textMediaImage: null,
  closingBanner: null,
} satisfies Record<string, string | null>;

export type LandingMedia = typeof LANDING_MEDIA;

/**
 * Claves de medios de la portada que se pueden editar desde Ajustes.
 * Se guardan dentro de `theme_config.landingMedia` (jsonb existente)
 * para no requerir migraciones de base de datos.
 */
export const LANDING_MEDIA_KEYS = [
  "heroImage",
  "video1",
  "video1Poster",
  "video3",
  "mediaFeature",
  "textMediaImage",
  "closingBanner",
] as const;

export type LandingMediaKey = (typeof LANDING_MEDIA_KEYS)[number];

export type ResolvedLandingMedia = Record<LandingMediaKey, string | null>;

/**
 * Mezcla los medios guardados en Ajustes sobre los valores por defecto
 * de `LANDING_MEDIA`. Un campo guardado como `null` o vacío cae al
 * respaldo actual, así nunca se quita lo que ya está funcionando.
 */
export function resolveLandingMedia(
  stored: Record<string, unknown> | null | undefined,
): ResolvedLandingMedia {
  const source = (stored ?? {}) as Record<string, unknown>;
  const pick = (key: LandingMediaKey): string | null => {
    const value = source[key];
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
    return LANDING_MEDIA[key];
  };

  return {
    heroImage: pick("heroImage"),
    video1: pick("video1"),
    video1Poster: pick("video1Poster"),
    video3: pick("video3"),
    mediaFeature: pick("mediaFeature"),
    textMediaImage: pick("textMediaImage"),
    closingBanner: pick("closingBanner"),
  };
}
