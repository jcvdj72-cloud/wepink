import type { CSSProperties } from "react";
import type { ThemeConfig } from "@/types/database.types";

export type ThemePalette = Required<ThemeConfig>;

export type StyleCollection = "boutique" | "chic" | "luxury";

export type PetalFinish = {
  gradientTop: string;
  gradientBottom: string;
  circleBg: string;
  iconColor: string;
  petalText: string;
  dots: [string, string, string];
};

export type BoutiquePreset = {
  id: string;
  name: string;
  shortName: string;
  collection: StyleCollection;
  tone: string;
  relationship: string;
  hint: string;
  palette: ThemePalette;
  finish?: PetalFinish;
};

// Compatibilidad con imports previos
export type BoutiqueHarmony = BoutiquePreset;

export type ThemeStyle = CSSProperties & Record<`--${string}`, string>;

export const THEME_FIELDS: {
  key: keyof ThemePalette;
  label: string;
  hint: string;
}[] = [
  { key: "background", label: "Fondo de la tienda", hint: "El ambiente general" },
  { key: "surface", label: "Tarjetas", hint: "Productos y vitrinas" },
  { key: "primary", label: "Color principal", hint: "Botones y destacados" },
  { key: "primarySoft", label: "Tono suave de apoyo", hint: "Fondos de apoyo" },
  { key: "rose", label: "Acento armónico", hint: "Contrastes y detalles" },
  { key: "text", label: "Texto principal", hint: "Títulos y nombres" },
  { key: "muted", label: "Texto secundario", hint: "Ayudas y descripciones" },
  { key: "border", label: "Líneas y bordes", hint: "Separadores finos" },
];

/**
 * Colección Boutique:
 * Tonos nobles inspirados en la estética de belleza y cuidado capilar
 * (Marfil, Champagne, Beige Arena, Moca, Café Espresso, Borgoña,
 * Rosa Empolvado, Malva, Verde Salvia y Negro Carbón).
 * Cada preset cuenta con una combinación completa y armónica
 * que transforma toda la portada manteniendo legibilidad óptima.
 */
export const BOUTIQUE_PRESETS: BoutiquePreset[] = [
  {
    id: "marfil-champagne",
    name: "Marfil & Champagne",
    shortName: "Champagne",
    collection: "boutique",
    tone: "Champagne dorado",
    relationship: "Champagne dorado + Fondo marfil sedoso",
    hint: "Luminoso, cálido y refinado con brillo de salón.",
    palette: {
      background: "#FAF7F0",
      surface: "#FFFFFF",
      primary: "#8C6320",
      primarySoft: "#F7ECDA",
      rose: "#EFE3D0",
      text: "#2E2218",
      muted: "#725B4C",
      border: "#EADCCB",
    },
  },
  {
    id: "beige-arena-moca",
    name: "Beige Arena & Moca",
    shortName: "Moca",
    collection: "boutique",
    tone: "Moca tostado",
    relationship: "Moca tostado + Fondo arena cálida",
    hint: "Cálido, terroso y envolvente como un spa boutique.",
    palette: {
      background: "#F8F3EC",
      surface: "#FFFFFF",
      primary: "#784A33",
      primarySoft: "#F4E6D8",
      rose: "#EBD6C3",
      text: "#2C1F18",
      muted: "#74594A",
      border: "#E8D7C8",
    },
  },
  {
    id: "cafe-espresso-caramelo",
    name: "Café Espresso & Caramelo",
    shortName: "Espresso",
    collection: "boutique",
    tone: "Café espresso",
    relationship: "Espresso profundo + Acentos caramelo suave",
    hint: "Intenso, sobrio y de alta gama con gran presencia.",
    palette: {
      background: "#F9F4EE",
      surface: "#FFFFFF",
      primary: "#4D2E1F",
      primarySoft: "#F3E0D1",
      rose: "#EACFBE",
      text: "#24160E",
      muted: "#6E5142",
      border: "#E5D3C4",
    },
  },
  {
    id: "borgona-oro-calido",
    name: "Borgoña & Oro Cálido",
    shortName: "Borgoña",
    collection: "boutique",
    tone: "Borgoña aterciopelado",
    relationship: "Borgoña cosmético + Destellos oro cálido",
    hint: "Regio, seductor y sofisticado de alta cosmética.",
    palette: {
      background: "#FAF2F4",
      surface: "#FFFFFF",
      primary: "#7E223B",
      primarySoft: "#F6E7CF",
      rose: "#F5D2DC",
      text: "#2B141D",
      muted: "#754F5E",
      border: "#EBD0D8",
    },
  },
  {
    id: "rosa-empolvado",
    name: "Rosa Empolvado & Oro Rosa",
    shortName: "Rosa",
    collection: "boutique",
    tone: "Rosa empolvado",
    relationship: "Rosa empolvado + Acentos oro rosa",
    hint: "Femenino, dulce y elegante sin caer en tonos chillones.",
    palette: {
      background: "#FCF2F5",
      surface: "#FFFFFF",
      primary: "#963255",
      primarySoft: "#F8DEE5",
      rose: "#F2CDD9",
      text: "#2F1822",
      muted: "#775363",
      border: "#ECD1DC",
    },
  },
  {
    id: "malva-amatista",
    name: "Malva & Amatista de Seda",
    shortName: "Malva",
    collection: "boutique",
    tone: "Malva amatista",
    relationship: "Malva amatista + Fondo bruma perla",
    hint: "Sereno, etéreo y exclusivo para cuidado personal.",
    palette: {
      background: "#F8F3F8",
      surface: "#FFFFFF",
      primary: "#6E2B60",
      primarySoft: "#EED9EB",
      rose: "#E2C6DE",
      text: "#2A1627",
      muted: "#6F5169",
      border: "#E6D2E4",
    },
  },
  {
    id: "verde-salvia-lino",
    name: "Verde Salvia & Lino Botánico",
    shortName: "Salvia",
    collection: "boutique",
    tone: "Verde salvia",
    relationship: "Verde salvia botánico + Fondo rocío fresco",
    hint: "Fresco, orgánico y revitalizante para el cabello y la piel.",
    palette: {
      background: "#F2F7F4",
      surface: "#FFFFFF",
      primary: "#285C42",
      primarySoft: "#D7EBDD",
      rose: "#E8ECE7",
      text: "#172D21",
      muted: "#4E695A",
      border: "#CEE2D5",
    },
  },
  {
    id: "negro-carbon-nude",
    name: "Negro Carbón & Nude Seda",
    shortName: "Carbón",
    collection: "boutique",
    tone: "Negro carbón de salón",
    relationship: "Negro carbón + Nude seda suave",
    hint: "Minimalista, escultural y de alta costura.",
    palette: {
      background: "#F8F5F5",
      surface: "#FFFFFF",
      primary: "#261E22",
      primarySoft: "#F3DDE3",
      rose: "#E8DCDE",
      text: "#1C1518",
      muted: "#66545B",
      border: "#E4D4D9",
    },
  },
];

/**
 * Colección Luxury:
 * Ocho combinaciones de alta gama (joya, metal y piedra) con
 * superficies profundas y acentos luminosos.
 */
export const LUXURY_PRESETS: BoutiquePreset[] = [
  {
    id: "lux-obsidiana-noir",
    name: "Obsidiana (Noir)",
    shortName: "Obsidiana",
    collection: "luxury",
    tone: "Noir carbón profundo",
    relationship: "Obsidiana negra + Marfil y platino",
    hint: "Negro puro de salón con acentos marfil y gris platino.",
    palette: {
      background: "#0E0E10",
      surface: "#17171A",
      primary: "#F8F7F4",
      primarySoft: "#2A2A2E",
      rose: "#A3A3A3",
      text: "#F8F7F4",
      muted: "#A3A3A3",
      border: "#2E2E33",
    },
  },
  {
    id: "lux-oro-imperial",
    name: "Oro Imperial (Sovereign Gold)",
    shortName: "Oro",
    collection: "luxury",
    tone: "Dorado antiguo mate",
    relationship: "Oro imperial + Crema seda y tinta",
    hint: "Dorado antiguo con superficies crema y texto tinta.",
    palette: {
      background: "#F7EFDD",
      surface: "#FFFFFF",
      primary: "#8A6A2F",
      primarySoft: "#EFE3C8",
      rose: "#D9B96A",
      text: "#1A1815",
      muted: "#5C4A2E",
      border: "#E2D3AE",
    },
  },
  {
    id: "lux-esmeralda-real",
    name: "Esmeralda Real (Royal Emerald)",
    shortName: "Esmeralda",
    collection: "luxury",
    tone: "Verde bosque profundo",
    relationship: "Esmeralda real + Menta pálida y dorado suave",
    hint: "Verde bosque casi negro con acentos menta y oro.",
    palette: {
      background: "#0D2B22",
      surface: "#14382D",
      primary: "#E6EFEA",
      primarySoft: "#1E4A3C",
      rose: "#C5A880",
      text: "#E6EFEA",
      muted: "#C5A880",
      border: "#245043",
    },
  },
  {
    id: "lux-zafiro-medianoche",
    name: "Zafiro Medianoche (Midnight Sapphire)",
    shortName: "Zafiro",
    collection: "luxury",
    tone: "Azul marino abisal",
    relationship: "Zafiro medianoche + Blanco hielo y plata",
    hint: "Azul marino profundo con acentos hielo y plata.",
    palette: {
      background: "#0F1C3F",
      surface: "#16264F",
      primary: "#F0F4F8",
      primarySoft: "#22345F",
      rose: "#B8C4D4",
      text: "#F0F4F8",
      muted: "#B8C4D4",
      border: "#2A3E6B",
    },
  },
  {
    id: "lux-burdeos-imperial",
    name: "Burdeos Imperial (Oxblood / Grand Cru)",
    shortName: "Burdeos",
    collection: "luxury",
    tone: "Rojo vino profundo",
    relationship: "Burdeos imperial + Rosa pergamino y oro viejo",
    hint: "Vino tinto muy oscuro con acentos pergamino y oro.",
    palette: {
      background: "#3B0D14",
      surface: "#4A121B",
      primary: "#F5EBE8",
      primarySoft: "#5A1A24",
      rose: "#C8A97E",
      text: "#F5EBE8",
      muted: "#C8A97E",
      border: "#6A2230",
    },
  },
  {
    id: "lux-alabastro-ivory",
    name: "Alabastro (Ivory Silk)",
    shortName: "Alabastro",
    collection: "luxury",
    tone: "Blanco cálido arquitectónico",
    relationship: "Alabastro cálido + Topo oscuro",
    hint: "Piedra caliza cálida con acentos topo y texto carbón.",
    palette: {
      background: "#EAE5DC",
      surface: "#F5F1EA",
      primary: "#6E655F",
      primarySoft: "#DDD5C9",
      rose: "#C9BFB2",
      text: "#1C1B19",
      muted: "#6E655F",
      border: "#D6CEC2",
    },
  },
  {
    id: "lux-caoba-cognac",
    name: "Caoba (Mahogany / Cognac)",
    shortName: "Caoba",
    collection: "luxury",
    tone: "Marrón cuero coñac",
    relationship: "Caoba cognac + Vainilla y cobre apagado",
    hint: "Cuero coñac oscuro con acentos vainilla y cobre.",
    palette: {
      background: "#3D1E10",
      surface: "#4A2717",
      primary: "#F6EFE6",
      primarySoft: "#5A3320",
      rose: "#B87D56",
      text: "#F6EFE6",
      muted: "#B87D56",
      border: "#6B3E28",
    },
  },
  {
    id: "lux-platino-titanium",
    name: "Platino (Titanium)",
    shortName: "Platino",
    collection: "luxury",
    tone: "Gris pizarra metálico",
    relationship: "Platino titanium + Blanco humo y perla",
    hint: "Pizarra fría con acentos blanco humo y gris perla.",
    palette: {
      background: "#3A3E42",
      surface: "#464B50",
      primary: "#F2F4F7",
      primarySoft: "#40464C",
      rose: "#AEB6BE",
      text: "#F2F4F7",
      muted: "#C4C9CE",
      border: "#5A6066",
    },
  },
];

export const CHIC_PRESETS: BoutiquePreset[] = [
  {
    id: "chic-rosa-ballet",
    name: "Rosa Ballet",
    shortName: "Ballet",
    collection: "chic",
    tone: "Rosa ballet suave",
    relationship: "Rosa ballet + crema porcelana",
    hint: "Delicado y romántico, ideal para campañas suaves.",
    palette: {
      background: "#FDF4F6",
      surface: "#FFFFFF",
      primary: "#9E4752",
      primarySoft: "#EBB5BC",
      rose: "#E3A6AE",
      text: "#5C262D",
      muted: "#8A5A63",
      border: "#F0D9DD",
    },
    finish: {
      gradientTop: "#EBB5BC",
      gradientBottom: "#D4919A",
      circleBg: "#FDF4F6",
      iconColor: "#9E4752",
      petalText: "#5C262D",
      dots: ["#5C262D", "#B86B74", "#FDF4F6"],
    },
  },
  {
    id: "chic-rosa-chicle",
    name: "Rosa Chicle / Pop",
    shortName: "Chicle",
    collection: "chic",
    tone: "Rosa chicle pop",
    relationship: "Rosa chicle + blanco humo",
    hint: "Vibrante y juvenil, perfecto para redes y campañas.",
    palette: {
      background: "#FFF0F6",
      surface: "#FFFFFF",
      primary: "#A6245B",
      primarySoft: "#EC689E",
      rose: "#E04F8A",
      text: "#4A0D27",
      muted: "#8A3A5C",
      border: "#F6D3E2",
    },
    finish: {
      gradientTop: "#EC689E",
      gradientBottom: "#C73873",
      circleBg: "#FFF0F6",
      iconColor: "#A6245B",
      petalText: "#FFFFFF",
      dots: ["#FFFFFF", "#F9A8C9", "#FFE3EE"],
    },
  },
  {
    id: "chic-rosa-palo",
    name: "Rosa Palo / Blush Editorial",
    shortName: "Palo",
    collection: "chic",
    tone: "Rosa palo empolvado",
    relationship: "Rosa palo + nude editorial",
    hint: "Suave y editorial, con un aire sofisticado y sereno.",
    palette: {
      background: "#FAF2F2",
      surface: "#FFFFFF",
      primary: "#7D4647",
      primarySoft: "#D79D9E",
      rose: "#C98A8B",
      text: "#3D1F20",
      muted: "#7A5254",
      border: "#EED6D6",
    },
    finish: {
      gradientTop: "#D79D9E",
      gradientBottom: "#B37475",
      circleBg: "#FAF2F2",
      iconColor: "#7D4647",
      petalText: "#3D1F20",
      dots: ["#3D1F20", "#995C5D", "#FAF2F2"],
    },
  },
  {
    id: "chic-frambuesa",
    name: "Frambuesa / Baya",
    shortName: "Frambuesa",
    collection: "chic",
    tone: "Frambuesa baya profunda",
    relationship: "Frambuesa + rosa claro",
    hint: "Intenso y goloso, con gran presencia y contraste.",
    palette: {
      background: "#FCEEF3",
      surface: "#FFFFFF",
      primary: "#7D1B3D",
      primarySoft: "#B53964",
      rose: "#9E2A52",
      text: "#2A0E18",
      muted: "#7A3A50",
      border: "#F2D2DE",
    },
    finish: {
      gradientTop: "#B53964",
      gradientBottom: "#7D1B3D",
      circleBg: "#FCEEF3",
      iconColor: "#7D1B3D",
      petalText: "#FFF7FA",
      dots: ["#FFF7FA", "#E38AA9", "#FCEEF3"],
    },
  },
  {
    id: "chic-lavanda",
    name: "Lavanda Suave",
    shortName: "Lavanda",
    collection: "chic",
    tone: "Lavanda suave",
    relationship: "Lavanda + bruma lila",
    hint: "Sereno y etéreo, con un toque moderno y femenino.",
    palette: {
      background: "#F7F3FC",
      surface: "#FFFFFF",
      primary: "#5E437A",
      primarySoft: "#AE95C7",
      rose: "#9D82B8",
      text: "#342147",
      muted: "#6A5A7E",
      border: "#E4D8F0",
    },
    finish: {
      gradientTop: "#AE95C7",
      gradientBottom: "#8669A3",
      circleBg: "#F7F3FC",
      iconColor: "#5E437A",
      petalText: "#342147",
      dots: ["#342147", "#7C5E99", "#F7F3FC"],
    },
  },
  {
    id: "chic-durazno",
    name: "Durazno / Melocotón Chic",
    shortName: "Durazno",
    collection: "chic",
    tone: "Durazno melocotón",
    relationship: "Durazno + crema cálida",
    hint: "Cálido y fresco, ideal para temporada de verano.",
    palette: {
      background: "#FFF4EF",
      surface: "#FFFFFF",
      primary: "#9E4C2E",
      primarySoft: "#F0A689",
      rose: "#E59373",
      text: "#4A2112",
      muted: "#8A5236",
      border: "#F6DCCF",
    },
    finish: {
      gradientTop: "#F0A689",
      gradientBottom: "#CF7959",
      circleBg: "#FFF4EF",
      iconColor: "#9E4C2E",
      petalText: "#4A2112",
      dots: ["#4A2112", "#B56243", "#FFF4EF"],
    },
  },
  {
    id: "chic-menta",
    name: "Menta / Agua Fresca",
    shortName: "Menta",
    collection: "chic",
    tone: "Menta agua fresca",
    relationship: "Menta + rocío verde",
    hint: "Fresco y natural, con una sensación limpia y botánica.",
    palette: {
      background: "#F1F9F7",
      surface: "#FFFFFF",
      primary: "#38695F",
      primarySoft: "#87B9AF",
      rose: "#73A99E",
      text: "#1D3B35",
      muted: "#4A6E66",
      border: "#D6EAE5",
    },
    finish: {
      gradientTop: "#87B9AF",
      gradientBottom: "#5B9186",
      circleBg: "#F1F9F7",
      iconColor: "#38695F",
      petalText: "#1D3B35",
      dots: ["#1D3B35", "#52857A", "#F1F9F7"],
    },
  },
  {
    id: "chic-crema-rosado",
    name: "Crema Rosado / Porcelana",
    shortName: "Crema",
    collection: "chic",
    tone: "Crema rosado porcelana",
    relationship: "Crema rosado + porcelana",
    hint: "Delicado y luminoso, con acabado de porcelana fina.",
    palette: {
      background: "#FFFDFC",
      surface: "#FFFFFF",
      primary: "#8A5A54",
      primarySoft: "#F7E6E2",
      rose: "#EED7D2",
      text: "#4A2E2B",
      muted: "#7A5A55",
      border: "#F0DBD6",
    },
    finish: {
      gradientTop: "#F7E6E2",
      gradientBottom: "#DEC0B9",
      circleBg: "#FFFDFC",
      iconColor: "#8A5A54",
      petalText: "#4A2E2B",
      dots: ["#4A2E2B", "#A87670", "#FFFDFC"],
    },
  },
];

// Alias para compatibilidad
export const BOUTIQUE_HARMONIES = BOUTIQUE_PRESETS;

// Coordenadas simétricas para 8 pétalos grandes (64x64px) en un círculo de radio 104px (336x336px)
export const PETAL_COORDINATES = [
  { left: 136, top: 32, rotation: 0 },
  { left: 210, top: 62, rotation: 45 },
  { left: 240, top: 136, rotation: 90 },
  { left: 210, top: 210, rotation: 135 },
  { left: 136, top: 240, rotation: 180 },
  { left: 62, top: 210, rotation: 225 },
  { left: 32, top: 136, rotation: 270 },
  { left: 62, top: 62, rotation: 315 },
] as const;

/**
 * Versión en PORCENTAJES (respecto al lienzo de 336px) de las coordenadas
 * de los pétalos. Permite un escenario fluido y siempre centrado que se
 * adapta a 375px sin recortes ni descentrado (left/top en % y tamaño en %).
 */
export const PETAL_POSITION = [
  { leftPct: 40.476, topPct: 9.524, rotation: 0 },
  { leftPct: 62.5, topPct: 18.452, rotation: 45 },
  { leftPct: 71.429, topPct: 40.476, rotation: 90 },
  { leftPct: 62.5, topPct: 62.5, rotation: 135 },
  { leftPct: 40.476, topPct: 71.429, rotation: 180 },
  { leftPct: 18.452, topPct: 62.5, rotation: 225 },
  { leftPct: 9.524, topPct: 40.476, rotation: 270 },
  { leftPct: 18.452, topPct: 18.452, rotation: 315 },
] as const;

function parseHex(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.trim().replace(/^#/, "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;

  if (!/^[0-9a-f]{6}$/i.test(full)) return null;

  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  };
}

function channel(value: number): number {
  const normalized = value / 255;
  return normalized <= 0.03928
    ? normalized / 12.92
    : Math.pow((normalized + 0.055) / 1.055, 2.4);
}

export function contrastRatio(a: string, b: string): number {
  const first = parseHex(a);
  const second = parseHex(b);
  if (!first || !second) return 1;

  const luminance = (rgb: { r: number; g: number; b: number }) =>
    0.2126 * channel(rgb.r) +
    0.7152 * channel(rgb.g) +
    0.0722 * channel(rgb.b);

  const firstLuminance = luminance(first);
  const secondLuminance = luminance(second);
  const lighter = Math.max(firstLuminance, secondLuminance);
  const darker = Math.min(firstLuminance, secondLuminance);

  return (lighter + 0.05) / (darker + 0.05);
}

export function matchPreset(palette: ThemePalette): string | null {
  const match = BOUTIQUE_PRESETS.find((item) =>
    THEME_FIELDS.every(
      ({ key }) =>
        item.palette[key].toLowerCase() === palette[key].toLowerCase(),
    ),
  );

  return match?.id ?? null;
}

export function matchHarmony(palette: ThemePalette): string | null {
  return matchPreset(palette);
}

export function matchLuxuryPreset(palette: ThemePalette): string | null {
  const match = LUXURY_PRESETS.find((item) =>
    THEME_FIELDS.every(
      ({ key }) =>
        item.palette[key].toLowerCase() === palette[key].toLowerCase(),
    ),
  );

  return match?.id ?? null;
}

export function matchChicPreset(palette: ThemePalette): string | null {
  const match = CHIC_PRESETS.find((item) =>
    THEME_FIELDS.every(
      ({ key }) =>
        item.palette[key].toLowerCase() === palette[key].toLowerCase(),
    ),
  );

  return match?.id ?? null;
}

export function paletteStyle(palette: ThemePalette): ThemeStyle {
  return {
    "--background": palette.background,
    "--surface": palette.surface,
    "--primary": palette.primary,
    "--primary-soft": palette.primarySoft,
    "--rose": palette.rose,
    "--foreground": palette.text,
    "--muted": palette.muted,
    "--border": palette.border,
    "--on-primary":
      contrastRatio("#FFFFFF", palette.primary) >= 4.5
        ? "#FFFFFF"
        : "#1A1A1A",
  };
}

/**
 * Mezcla lineal entre dos colores hexadecimales.
 * `weight` 0 devuelve `a`, 1 devuelve `b`. Pensado para componer
 * degradados armónicos derivados de una paleta existente.
 */
export function mixColors(a: string, b: string, weight = 0.5): string {
  const first = parseHex(a);
  const second = parseHex(b);
  if (!first || !second) return a;

  const w = Math.min(1, Math.max(0, weight));
  const toHex = (value: number) =>
    Math.round(value).toString(16).padStart(2, "0");

  const r = first.r * (1 - w) + second.r * w;
  const g = first.g * (1 - w) + second.g * w;
  const blue = first.b * (1 - w) + second.b * w;

  return `#${toHex(r)}${toHex(g)}${toHex(blue)}`;
}

/**
 * Convierte un color hexadecimal a `rgba(...)` con la opacidad indicada.
 * Útil para velos y sombras derivadas del color exacto de un preset.
 */
export function withAlpha(hex: string, alpha: number): string {
  const parsed = parseHex(hex);
  if (!parsed) return hex;

  const a = Math.min(1, Math.max(0, alpha));
  return `rgba(${parsed.r}, ${parsed.g}, ${parsed.b}, ${a})`;
}
