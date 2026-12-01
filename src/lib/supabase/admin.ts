import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { getPublicEnv, getServiceRoleKey } from "@/lib/env";
import type { Database } from "@/types/database.types";

// Solo para rutas de servidor y acciones controladas.
// Nunca importar este archivo desde un componente de cliente.
export function createAdminClient() {
  const { url } = getPublicEnv();

  return createSupabaseClient<Database>(url, getServiceRoleKey(), {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}
