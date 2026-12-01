import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { getPublicEnv } from "@/lib/env";
import type { Database } from "@/types/database.types";

// Cliente de solo lectura para la tienda pública.
// No usa cookies: las clientas no tienen cuenta.
export function createPublicClient() {
  const { url, anonKey } = getPublicEnv();

  return createSupabaseClient<Database>(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
