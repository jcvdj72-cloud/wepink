"use server";

import { revalidatePath } from "next/cache";
import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { getPublicEnv } from "@/lib/env";
import type { Database, PublicationType } from "@/types/database.types";

export type PublicationState = { error: string | null };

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

export async function createPublicationAction(
  _previous: PublicationState,
  formData: FormData,
): Promise<PublicationState> {
  const token = await requireAdminToken();
  if (!token) return { error: "Sin acceso." };

  const type = String(formData.get("type") ?? "product") as PublicationType;
  const productId = String(formData.get("product_id") ?? "") || null;
  const title = String(formData.get("title") ?? "").trim();
  const subtitle = String(formData.get("subtitle") ?? "").trim() || null;

  if (title.length < 2) return { error: "Escribe un título." };

  const supabase = await authedClient(token);

  let imageUrl: string | null = null;
  if (productId) {
    const { data: product } = await supabase
      .from("products")
      .select("images")
      .eq("id", productId)
      .maybeSingle();
    imageUrl = product?.images?.[0] ?? null;
  }

  const { error } = await supabase.from("publication_posts").insert({
    type,
    title,
    subtitle,
    image_url: imageUrl,
    product_id: productId,
    payload: { product_id: productId },
  });

  revalidatePath("/admin/publicaciones");
  return { error: error?.message ?? null };
}