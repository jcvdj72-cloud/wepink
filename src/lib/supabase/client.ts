import { createBrowserClient } from "@supabase/ssr";
import { getPublicEnv } from "@/lib/env";
import type { Database } from "@/types/database.types";

export function createClient() {
  const { url, anonKey } = getPublicEnv();
  return createBrowserClient<Database>(url, anonKey);
}
