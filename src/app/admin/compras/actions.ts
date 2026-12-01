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

function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

function revalidateCommon() {
  revalidatePath("/admin/compras");
  revalidatePath("/admin/productos");
  revalidatePath("/catalogo");
  revalidatePath("/admin");
}

export type CompraState = { error: string | null; ok?: boolean };

export async function registerPurchase(
  _previous: CompraState,
  formData: FormData,
): Promise<CompraState> {
  const token = await requireAdminToken();
  if (!token) return { error: "Sin acceso." };

  const productId = String(formData.get("productId") ?? "").trim();
  const quantity = Number(formData.get("quantity") ?? 0);
  const cost = Number(formData.get("cost") ?? 0);
  const note = String(formData.get("note") ?? "").trim();

  if (!productId) return { error: "Elige un producto." };
  if (!Number.isInteger(quantity) || quantity < 1) {
    return { error: "Cantidad inválida." };
  }
  if (!Number.isFinite(cost) || cost < 0) return { error: "Costo inválido." };

  const supabase = await authedClient(token);

  const { error: purchaseError } = await supabase.from("purchases").insert({
    product_id: productId,
    quantity,
    cost,
    note: note || null,
  });
  if (purchaseError) return { error: purchaseError.message };

  const { data: current } = await supabase
    .from("products")
    .select("stock")
    .eq("id", productId)
    .single();
  if (!current) return { error: "No existe el producto." };

  const { error: stockError } = await supabase
    .from("products")
    .update({
      stock: (Number(current.stock) || 0) + quantity,
      updated_at: new Date().toISOString(),
    })
    .eq("id", productId);
  if (stockError) return { error: stockError.message };

  revalidateCommon();
  return { error: null, ok: true };
}

export type CreateProductResult = {
  ok: boolean;
  error?: string;
  productId?: string;
  productName?: string;
};

export async function createProductWithPurchaseAndReturn(
  _previous: CreateProductResult,
  formData: FormData,
): Promise<CreateProductResult> {
  const token = await requireAdminToken();
  if (!token) return { ok: false, error: "Sin acceso." };

  const name = String(formData.get("name") ?? "").trim();
  const price = Number(formData.get("price") ?? 0);
  const quantity = Number(formData.get("quantity") ?? 0);
  const cost = Number(formData.get("cost") ?? 0);
  const note = String(formData.get("note") ?? "").trim();

  if (name.length < 2) return { ok: false, error: "Escribe un nombre." };
  if (!Number.isFinite(price) || price < 0) return { ok: false, error: "Precio inválido." };
  if (!Number.isInteger(quantity) || quantity < 0) {
    return { ok: false, error: "Cantidad inválida." };
  }
  if (!Number.isFinite(cost) || cost < 0) return { ok: false, error: "Costo inválido." };

  const supabase = await authedClient(token);
  const base = slugify(name) || "producto";

  const { data: created, error: productError } = await supabase
    .from("products")
    .insert({
      name,
      slug: `${base}-${crypto.randomUUID().slice(0, 8)}`,
      price,
      stock: quantity,
      availability: "available",
      is_active: true,
      images: [],
    })
    .select("id")
    .single();
  if (productError) return { ok: false, error: productError.message };

  const newId = created?.id;
  if (!newId) return { ok: false, error: "No se pudo crear el producto." };

  // Registra la inversión (compra) vinculada al producto nuevo, igual que en
  // /admin/compras. Si la cantidad es 0, igual se crea el producto para que
  // pueda seleccionarse en la rifa; la compra es opcional.
  if (quantity > 0 || cost > 0) {
    const { error: purchaseError } = await supabase.from("purchases").insert({
      product_id: newId,
      quantity,
      cost,
      note: note || null,
    });
    if (purchaseError) return { ok: false, error: purchaseError.message };
  }

  revalidateCommon();
  revalidatePath("/admin/rifas");
  return { ok: true, productId: newId, productName: name };
}

export async function createProductWithPurchase(
  _previous: CompraState,
  formData: FormData,
): Promise<CompraState> {
  const token = await requireAdminToken();
  if (!token) return { error: "Sin acceso." };

  const name = String(formData.get("name") ?? "").trim();
  const price = Number(formData.get("price") ?? 0);
  const quantity = Number(formData.get("quantity") ?? 0);
  const cost = Number(formData.get("cost") ?? 0);
  const note = String(formData.get("note") ?? "").trim();

  if (name.length < 2) return { error: "Escribe un nombre." };
  if (!Number.isFinite(price) || price < 0) return { error: "Precio inválido." };
  if (!Number.isInteger(quantity) || quantity < 0) {
    return { error: "Cantidad inválida." };
  }
  if (!Number.isFinite(cost) || cost < 0) return { error: "Costo inválido." };

  const supabase = await authedClient(token);
  const base = slugify(name) || "producto";

  const { data: created, error: productError } = await supabase
    .from("products")
    .insert({
      name,
      slug: `${base}-${crypto.randomUUID().slice(0, 8)}`,
      price,
      stock: quantity,
      availability: "available",
      is_active: true,
      images: [],
    })
    .select("id")
    .single();
  if (productError) return { error: productError.message };

  const newId = created?.id;
  if (!newId) return { error: "No se pudo crear el producto." };

  const { error: purchaseError } = await supabase.from("purchases").insert({
    product_id: newId,
    quantity,
    cost,
    note: note || null,
  });
  if (purchaseError) return { error: purchaseError.message };

  revalidateCommon();
  return { error: null, ok: true };
}
