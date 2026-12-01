"use server";

import { revalidatePath } from "next/cache";
import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { getPublicEnv } from "@/lib/env";
import type { Database } from "@/types/database.types";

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

export type GastoState = { error: string | null; ok?: boolean };

export async function addExpense(
  _previous: GastoState,
  formData: FormData,
): Promise<GastoState> {
  const token = await requireAdminToken();
  if (!token) return { error: "Sin acceso." };

  const amount = Number(formData.get("amount") ?? 0);
  const description = String(formData.get("description") ?? "").trim();

  if (!Number.isFinite(amount) || amount < 0) return { error: "Monto inválido." };

  const supabase = await authedClient(token);
  const { error } = await supabase.from("expenses").insert({
    amount,
    description: description || "Gasto",
  });
  if (error) return { error: error.message };

  revalidatePath("/admin/gastos");
  revalidatePath("/admin");
  return { error: null, ok: true };
}
