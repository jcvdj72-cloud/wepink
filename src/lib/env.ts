// Configuración de Supabase.
// Las variables NEXT_PUBLIC_ se leen de forma estática para que Next las
// incruste en el navegador. La service_role solo se usa en el servidor.

const PUBLIC_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const PUBLIC_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export type PublicEnv = {
  url: string;
  anonKey: string;
};

function configError(message: string): never {
  throw new Error(`[config] ${message}`);
}

function decodeJwtRole(key: string): string | null {
  const part = key.split(".")[1];
  if (!part) return null;
  try {
    const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const payload = JSON.parse(atob(padded)) as { role?: unknown };
    return typeof payload.role === "string" ? payload.role : null;
  } catch {
    return null;
  }
}

let cached: PublicEnv | null = null;

export function getPublicEnv(): PublicEnv {
  if (cached) return cached;

  const url = PUBLIC_URL?.trim();
  const anonKey = PUBLIC_ANON_KEY?.trim();

  if (!url) {
    configError(
      "Falta NEXT_PUBLIC_SUPABASE_URL en .env.local (debe ser https://tu-proyecto.supabase.co).",
    );
  }
  if (!anonKey) {
    configError("Falta NEXT_PUBLIC_SUPABASE_ANON_KEY en .env.local.");
  }
  if (!/^https?:\/\//i.test(url)) {
    configError(
      "NEXT_PUBLIC_SUPABASE_URL no parece una URL. Debe verse así: https://tu-proyecto.supabase.co",
    );
  }
  if (anonKey.startsWith("sb_secret_")) {
    configError(
      "NEXT_PUBLIC_SUPABASE_ANON_KEY tiene una clave secreta. Usa la publishable key (sb_publishable_...).",
    );
  }
  if (decodeJwtRole(anonKey) === "service_role") {
    configError(
      "NEXT_PUBLIC_SUPABASE_ANON_KEY parece la service_role. Usa la publishable/anon key.",
    );
  }

  cached = { url: url.replace(/\/+$/, ""), anonKey };
  return cached;
}

export function getServiceRoleKey(): string {
  if (typeof window !== "undefined") {
    configError("La service_role_key solo puede usarse en el servidor.");
  }

  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!key || key.includes("tu-service-role-key")) {
    configError(
      "Falta SUPABASE_SERVICE_ROLE_KEY real en .env.local (clave secreta sb_secret_... o service_role).",
    );
  }
  if (key.startsWith("sb_publishable_")) {
    configError(
      "SUPABASE_SERVICE_ROLE_KEY tiene una clave publicable. Usa la clave secreta (sb_secret_...).",
    );
  }
  // Si es un JWT (formato legacy), verificar que el rol sea service_role.
  // Si es el nuevo formato sb_secret_, confiar en que es la clave secreta.
  if (key.split(".").length === 3) {
    const role = decodeJwtRole(key);
    if (role && role !== "service_role") {
      configError(
        `SUPABASE_SERVICE_ROLE_KEY tiene rol "${role}" pero debe ser "service_role". ` +
          "Copia la clave secreta (service_role) desde Supabase → Project Settings → API Keys.",
      );
    }
  }

  return key;
}
