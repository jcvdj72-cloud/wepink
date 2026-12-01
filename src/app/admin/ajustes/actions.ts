"use server";

import { revalidatePath } from "next/cache";
import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPublicEnv } from "@/lib/env";
import { BOUTIQUE_PRESETS } from "@/lib/theme-presets";
import { DEFAULT_TICKER_TEXT } from "@/lib/settings";
import { LANDING_MEDIA_KEYS } from "@/lib/landing-media";
import type { Database } from "@/types/database.types";

export type SettingsState = { error: string | null; saved: boolean };

const HEX_COLOR = /^#[0-9a-f]{6}$/i;
const SAFE_THEME = BOUTIQUE_PRESETS[0].palette;

function safeColor(value: string, fallback: string): string {
  const clean = value.trim();

  if (/^#[0-9a-f]{3}$/i.test(clean)) {
    const [r, g, b] = clean.slice(1).split("");
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }

  return HEX_COLOR.test(clean) ? clean.toUpperCase() : fallback;
}

async function requireAdminToken(): Promise<string | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) return null;
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session?.access_token ?? null;
}

async function authedClient(token: string | null): Promise<SupabaseClient<Database>> {
  if (!token) return createClient();
  const { url, anonKey } = getPublicEnv();
  return createSupabaseClient<Database>(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
}

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
const ALLOWED_VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"] as const;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
const VIDEO_BUCKET = "videos";

function imageExtension(type: string): string | null {
  if (type === "image/png") return "png";
  if (type === "image/webp") return "webp";
  if (type === "image/jpeg") return "jpg";
  return null;
}

function videoExtension(type: string): string | null {
  if (type === "video/mp4") return "mp4";
  if (type === "video/webm") return "webm";
  if (type === "video/quicktime") return "mov";
  return null;
}

/**
 * Crea el bucket público `videos` si no existe, con los MIME types de video
 * permitidos. Usa la service_role (solo servidor). No toca migraciones SQL.
 */
async function ensureVideosBucket(): Promise<void> {
  const admin = createAdminClient();
  const { data: existing } = await admin.storage.getBucket(VIDEO_BUCKET);
  if (existing) return;
  await admin.storage.createBucket(VIDEO_BUCKET, {
    public: true,
    fileSizeLimit: MAX_VIDEO_BYTES,
    allowedMimeTypes: [...ALLOWED_VIDEO_TYPES],
  });
}

/**
 * Prepara la subida de un video: verifica admin, crea el bucket si falta y
 * devuelve la ruta de subida. El archivo se sube directamente desde el
 * navegador al bucket público `videos` (evita el límite de 1 MB de las
 * Server Actions). No expone la service_role_key.
 */
export async function prepareVideoUpload(
  storageKey: string,
  fileName: string,
  fileSize: number,
  mimeType: string,
): Promise<{ ok: boolean; path?: string; bucket?: string; error?: string }> {
  const token = await requireAdminToken();
  if (!token) return { ok: false, error: "Sin acceso." };

  const mime = (ALLOWED_VIDEO_TYPES as readonly string[]).includes(mimeType)
    ? mimeType
    : /\.mov$/i.test(fileName)
      ? "video/quicktime"
      : /\.webm$/i.test(fileName)
        ? "video/webm"
        : /\.mp4$/i.test(fileName)
          ? "video/mp4"
          : mimeType;

  if (!(ALLOWED_VIDEO_TYPES as readonly string[]).includes(mime)) {
    return {
      ok: false,
      error: "Formato de video no permitido. Usa MP4, WebM o MOV.",
    };
  }
  if (fileSize > MAX_VIDEO_BYTES) {
    const maxMb = Math.round(MAX_VIDEO_BYTES / (1024 * 1024));
    return { ok: false, error: `El video supera los ${maxMb} MB.` };
  }

  try {
    await ensureVideosBucket();
  } catch {
    return {
      ok: false,
      error:
        "No se pudo preparar el espacio de video. Verifica la clave de servicio del servidor.",
    };
  }

  const ext = videoExtension(mime);
  if (!ext) return { ok: false, error: "No se pudo determinar el formato." };

  const safeKey = storageKey.replace(/[^a-z0-9_-]/gi, "_").slice(0, 40);
  const path = `landing/${safeKey}-${crypto.randomUUID()}.${ext}`;
  return { ok: true, path, bucket: VIDEO_BUCKET };
}

/**
 * Devuelve la URL pública de un archivo subido al bucket `videos`.
 */
export async function getVideoPublicUrl(
  path: string,
): Promise<{ ok: boolean; url?: string }> {
  const admin = createAdminClient();
  const { data } = admin.storage.from(VIDEO_BUCKET).getPublicUrl(path);
  return { ok: true, url: data.publicUrl };
}

export async function uploadBrandImage(
  kind: "logo" | "qr",
  file: File,
): Promise<{ ok: boolean; url?: string; error?: string }> {
  const token = await requireAdminToken();
  if (!token) return { ok: false, error: "Sin acceso." };

  if (!file || typeof file.arrayBuffer !== "function") {
    return { ok: false, error: "Falta la imagen." };
  }
  if (file.size > 5 * 1024 * 1024) {
    return { ok: false, error: "La imagen supera los 5 MB." };
  }

  const ext = imageExtension(file.type);
  if (!ext || !(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    return { ok: false, error: "Formato no permitido. Usa JPG, PNG o WebP." };
  }

  const supabase = await authedClient(token);
  const path = `ajustes/${kind}-${crypto.randomUUID()}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  const { error } = await supabase.storage
    .from("catalogo")
    .upload(path, buffer, { contentType: file.type, upsert: false });

  if (error) return { ok: false, error: error.message };

  const { data } = supabase.storage.from("catalogo").getPublicUrl(path);
  return { ok: true, url: data.publicUrl };
}

/**
 * Sube una imagen de la portada de la landing al bucket público
 * `catalogo`. Los videos NO se suben aquí (supera el límite de 1 MB de
 * las Server Actions): se suben directo desde el cliente al bucket
 * `videos` usando prepareVideoUpload + createClient del navegador.
 * No expone la service_role_key: usa el cliente autenticado con el token
 * de la administradora.
 */
export async function uploadLandingMedia(
  key: string,
  file: File,
): Promise<{ ok: boolean; url?: string; error?: string }> {
  const token = await requireAdminToken();
  if (!token) return { ok: false, error: "Sin acceso." };

  if (!file || typeof file.arrayBuffer !== "function") {
    return { ok: false, error: "Falta el archivo." };
  }

  const isImage = (ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type);
  const isVideo = (ALLOWED_VIDEO_TYPES as readonly string[]).includes(file.type);

  if (isVideo) {
    return {
      ok: false,
      error:
        "Los videos se suben directo desde el navegador. Usa el cargador del campo.",
    };
  }

  if (!isImage) {
    return {
      ok: false,
      error: "Formato no permitido. Usa JPG, PNG o WebP.",
    };
  }

  if (file.size > MAX_IMAGE_BYTES) {
    const maxMb = Math.round(MAX_IMAGE_BYTES / (1024 * 1024));
    return { ok: false, error: `La imagen supera los ${maxMb} MB.` };
  }

  const ext = imageExtension(file.type);
  if (!ext) return { ok: false, error: "No se pudo determinar el formato." };

  const supabase = await authedClient(token);
  const safeKey = key.replace(/[^a-z0-9_-]/gi, "_").slice(0, 40);
  const path = `landing/${safeKey}-${crypto.randomUUID()}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  const { error } = await supabase.storage
    .from("catalogo")
    .upload(path, buffer, { contentType: file.type, upsert: false });

  if (error) return { ok: false, error: error.message };

  const { data } = supabase.storage.from("catalogo").getPublicUrl(path);
  return { ok: true, url: data.publicUrl };
}

export async function updateSettings(
  _previous: SettingsState,
  formData: FormData,
): Promise<SettingsState> {
  const token = await requireAdminToken();
  if (!token) return { error: "Sin acceso.", saved: false };

  const read = (key: string) => String(formData.get(key) ?? "").trim();
  const ttl = Number(formData.get("ttl") ?? 120);
  if (!Number.isFinite(ttl) || ttl < 5 || ttl > 10080) {
    return {
      error: "El tiempo de reserva debe estar entre 5 y 10080 minutos.",
      saved: false,
    };
  }

  const theme = {
    background: safeColor(read("background"), SAFE_THEME.background),
    surface: safeColor(read("surface"), SAFE_THEME.surface),
    primary: safeColor(read("primary"), SAFE_THEME.primary),
    primarySoft: safeColor(read("primarySoft"), SAFE_THEME.primarySoft),
    rose: safeColor(read("rose"), SAFE_THEME.rose),
    text: safeColor(read("text"), SAFE_THEME.text),
    muted: safeColor(read("muted"), SAFE_THEME.muted),
    border: safeColor(read("border"), SAFE_THEME.border),
    tickerText: read("tickerText") || DEFAULT_TICKER_TEXT,
    tickerEnabled: formData.get("tickerEnabled") === "on",
    landingMedia: LANDING_MEDIA_KEYS.reduce<Record<string, string | null>>(
      (acc, key) => {
        const value = read(`landing_${key}`);
        acc[key] = value.length > 0 ? value : null;
        return acc;
      },
      {},
    ),
  };

  const supabase = await authedClient(token);
  const { error } = await supabase
    .from("store_settings")
    .update({
      logo_url: read("logoUrl") || null,
      qr_image_url: read("qrUrl") || null,
      payment_instructions: read("paymentInstructions") || null,
      whatsapp: read("whatsapp") || null,
      reservation_ttl_minutes: ttl,
      theme_config: theme,
      updated_at: new Date().toISOString(),
    })
    .eq("id", 1);

  if (error) {
    return { error: error.message, saved: false };
  }

  revalidatePath("/admin/ajustes");
  revalidatePath("/");
  return { error: null, saved: true };
}