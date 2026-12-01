"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient as createSupabaseClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPublicEnv } from "@/lib/env";
import type { Database } from "@/types/database.types";

type AdminSession = { user: User; token: string | null };

async function requireAdmin(): Promise<AdminSession | null> {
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
  return { user, token: session?.access_token ?? null };
}

// Cliente autenticado con el token del usuario: garantiza rol `authenticated`
// aunque la cookie de sesión no se propague en el server action.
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

export async function salir() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/mi-tienda/entrar");
}

export async function updateStock(id: string, delta: number) {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Sin acceso." };
  const supabase = await authedClient(admin.token);
  const { data: current } = await supabase
    .from("products")
    .select("stock")
    .eq("id", id)
    .single();
  if (!current) return { ok: false, error: "No existe el producto." };
  const next = Math.max(0, current.stock + delta);
  const { error } = await supabase
    .from("products")
    .update({ stock: next, updated_at: new Date().toISOString() })
    .eq("id", id);
  revalidatePath("/admin/productos");
  return error ? { ok: false, error: error.message } : { ok: true, stock: next };
}

export async function updatePrice(id: string, price: number) {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Sin acceso." };
  if (!Number.isFinite(price) || price < 0) {
    return { ok: false, error: "Precio inválido." };
  }
  const supabase = await authedClient(admin.token);
  const { error } = await supabase
    .from("products")
    .update({ price, updated_at: new Date().toISOString() })
    .eq("id", id);
  revalidatePath("/admin/productos");
  return error ? { ok: false, error: error.message } : { ok: true, price };
}

export async function updateAvailability(
  id: string,
  availability: "available" | "sold_out" | "made_to_order",
) {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Sin acceso." };
  const supabase = await authedClient(admin.token);
  const { error } = await supabase
    .from("products")
    .update({ availability, updated_at: new Date().toISOString() })
    .eq("id", id);
  revalidatePath("/admin/productos");
  return error ? { ok: false, error: error.message } : { ok: true, availability };
}

export async function toggleActive(id: string, isActive: boolean) {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Sin acceso." };
  const supabase = await authedClient(admin.token);
  const { error } = await supabase
    .from("products")
    .update({ is_active: isActive, updated_at: new Date().toISOString() })
    .eq("id", id);
  revalidatePath("/admin/productos");
  revalidatePath("/catalogo");
  return error ? { ok: false, error: error.message } : { ok: true, isActive };
}

export type CreateState = { error: string | null };

export async function createProduct(formData: FormData) {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Sin acceso." };
  const name = String(formData.get("name") ?? "").trim();
  const price = Number(formData.get("price") ?? 0);
  const stock = Number(formData.get("stock") ?? 0);
  const availability = String(formData.get("availability") ?? "available");
  const categoryId = String(formData.get("category_id") ?? "") || null;

  if (name.length < 2) return { ok: false, error: "Escribe un nombre." };
  if (!Number.isFinite(price) || price < 0) {
    return { ok: false, error: "Precio inválido." };
  }
  if (!Number.isFinite(stock) || stock < 0) {
    return { ok: false, error: "Stock inválido." };
  }

  const supabase = await authedClient(admin.token);
  const base = slugify(name) || "producto";
  const { data: created, error } = await supabase
    .from("products")
    .insert({
      name,
      slug: `${base}-${crypto.randomUUID().slice(0, 8)}`,
      price,
      stock,
      availability: availability as
        | "available"
        | "sold_out"
        | "made_to_order",
      category_id: categoryId,
      is_active: true,
    })
    .select("id")
    .single();

  if (error) return { ok: false, error: error.message };

  const file = formData.get("file");
  const newId = created?.id;
  if (newId && file && typeof (file as File).arrayBuffer === "function") {
    const image = file as File;
    if (image.size > 0 && image.size <= 5 * 1024 * 1024) {
      const ext =
        image.type === "image/png" ? "png" : image.type === "image/webp" ? "webp" : "jpg";
      const path = `productos/${crypto.randomUUID()}.${ext}`;
      const buffer = Buffer.from(await image.arrayBuffer());
      const { error: uploadError } = await supabase.storage
        .from("catalogo")
        .upload(path, buffer, { contentType: image.type, upsert: false });
      if (!uploadError) {
        const { data: pub } = supabase.storage.from("catalogo").getPublicUrl(path);
        await supabase.from("products").update({ images: [pub.publicUrl] }).eq("id", newId);
      }
    }
  }

  revalidatePath("/admin/productos");
  revalidatePath("/catalogo");
  return { ok: true };
}

export async function createProductAction(
  _previous: CreateState,
  formData: FormData,
): Promise<CreateState> {
  const result = await createProduct(formData);
  return { error: result.ok ? null : result.error ?? "No se pudo crear." };
}

export async function confirmReservation(id: string) {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Sin acceso." };
  const supabase = await authedClient(admin.token);
  const { error } = await supabase.rpc("confirm_payment", {
    p_reservation_id: id,
  });
  revalidatePath("/admin/reservas");
  revalidatePath("/admin");
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function deliverReservation(id: string) {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Sin acceso." };
  const supabase = await authedClient(admin.token);
  const { error } = await supabase.rpc("mark_delivered", {
    p_reservation_id: id,
  });
  revalidatePath("/admin/reservas");
  revalidatePath("/admin");
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function cancelReservation(id: string, reason: string) {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Sin acceso." };
  const supabase = await authedClient(admin.token);
  const { error } = await supabase.rpc("cancel_reservation", {
    p_reservation_id: id,
    p_reason: reason || "Cancelada por la tienda",
  });
  revalidatePath("/admin/reservas");
  revalidatePath("/admin/productos");
  revalidatePath("/admin");
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function getProofSignedUrl(storagePath: string) {
  if (!(await requireAdmin())) return null;
  const admin = createAdminClient();
  const { data } = await admin.storage
    .from("comprobantes")
    .createSignedUrl(storagePath, 60 * 30);
  return data?.signedUrl ?? null;
}

export async function uploadProductImage(file: File) {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Sin acceso." };
  if (!file || typeof file.arrayBuffer !== "function") {
    return { ok: false, error: "Falta la imagen." };
  }
  if (file.size > 5 * 1024 * 1024) {
    return { ok: false, error: "La imagen supera los 5 MB." };
  }
  const ext =
    file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const supabase = await authedClient(admin.token);
  const path = `productos/${crypto.randomUUID()}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  const { error } = await supabase.storage
    .from("catalogo")
    .upload(path, buffer, { contentType: file.type, upsert: false });
  if (error) return { ok: false, error: error.message };
  const { data } = supabase.storage.from("catalogo").getPublicUrl(path);
  return { ok: true, url: data.publicUrl };
}

export type ManualReservationState = { error: string | null; ok?: boolean };

export async function createManualReservation(
  _previous: ManualReservationState,
  formData: FormData,
): Promise<ManualReservationState> {
  const admin = await requireAdmin();
  if (!admin) return { error: "Sin acceso." };

  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const productId = String(formData.get("productId") ?? "").trim();
  const quantity = Number(formData.get("quantity") ?? 1);
  const notes = String(formData.get("notes") ?? "").trim() || null;

  if (name.length < 2) return { error: "Escribe el nombre." };
  if (phone.replace(/\D/g, "").length < 7) return { error: "WhatsApp inválido." };
  if (!productId) return { error: "Elige un producto." };
  if (!Number.isInteger(quantity) || quantity < 1) return { error: "Cantidad inválida." };

  const supabase = await authedClient(admin.token);
  const { data, error } = await supabase.rpc("create_reservation", {
    p_customer_name: name,
    p_customer_phone: phone,
    p_items: [{ product_id: productId, quantity }],
    p_origin: "whatsapp",
    p_notes: notes,
  });

  if (error) return { error: error.message };

  const row = Array.isArray(data) ? data[0] : data;
  const newId = row?.out_reservation_id;
  if (formData.get("paid") === "on" && newId) {
    const { error: confirmError } = await supabase.rpc("confirm_payment", {
      p_reservation_id: newId,
    });
    if (confirmError) return { error: confirmError.message };
  }

  revalidatePath("/admin/reservas");
  revalidatePath("/admin/productos");
  revalidatePath("/admin");
  return { error: null, ok: true };
}

export async function updateProductName(id: string, name: string) {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Sin acceso." };
  const cleanName = name.trim();
  if (cleanName.length < 2) return { ok: false, error: "Escribe un nombre." };
  const supabase = await authedClient(admin.token);
  const { error } = await supabase
    .from("products")
    .update({ name: cleanName, updated_at: new Date().toISOString() })
    .eq("id", id);
  revalidatePath("/admin/productos");
  revalidatePath("/catalogo");
  return error ? { ok: false, error: error.message } : { ok: true, name: cleanName };
}

export async function updateProductImages(id: string, images: string[]) {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Sin acceso." };
  const supabase = await authedClient(admin.token);
  const { error } = await supabase
    .from("products")
    .update({ images, updated_at: new Date().toISOString() })
    .eq("id", id);
  revalidatePath("/admin/productos");
  revalidatePath("/catalogo");
  return error ? { ok: false, error: error.message } : { ok: true };
}