"use server";

import { revalidatePath } from "next/cache";
import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPublicEnv } from "@/lib/env";
import type { Database, RaffleStatus } from "@/types/database.types";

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

export async function generateRaffleNumbers(
  raffleId: string,
  from: number,
  to: number,
) {
  const token = await requireAdminToken();
  if (!token) return { ok: false, error: "Sin acceso." };
  const supabase = await authedClient(token);
  const { data, error } = await supabase.rpc("create_raffle_numbers", {
    p_raffle_id: raffleId,
    p_from: from,
    p_to: to,
  });
  revalidatePath("/admin/rifas");
  if (error) return { ok: false, error: error.message };
  return { ok: true, count: Number(data) || 0 };
}

export async function setRaffleNumberStatus(
  raffleId: string,
  number: number,
  status: "available" | "reserved" | "paid",
) {
  const token = await requireAdminToken();
  if (!token) return { ok: false, error: "Sin acceso." };
  const supabase = await authedClient(token);
  const patch: {
    status: "available" | "reserved" | "paid";
    updated_at: string;
    reservation_id?: string | null;
    buyer_name?: string | null;
    buyer_phone?: string | null;
    paid_at?: string | null;
  } = { status, updated_at: new Date().toISOString() };

  if (status === "available") {
    patch.reservation_id = null;
    patch.buyer_name = null;
    patch.buyer_phone = null;
    patch.paid_at = null;
  } else if (status === "paid") {
    patch.paid_at = new Date().toISOString();
  }

  const { error } = await supabase
    .from("raffle_numbers")
    .update(patch)
    .eq("raffle_id", raffleId)
    .eq("number", number);
  revalidatePath("/admin/rifas");
  revalidatePath("/rifas");
  revalidatePath("/admin");
  return error ? { ok: false, error: error.message } : { ok: true };
}

export type RafflePatch = {
  title?: string;
  description?: string | null;
  rules?: string | null;
  price_per_number?: number;
  draw_at?: string | null;
  product_id?: string | null;
  prize_image_url?: string | null;
  columns_count?: number;
  card_bg?: string;
  accent?: string;
  available_color?: string;
  reserved_color?: string;
  paid_color?: string;
  winners_count?: number;
  occupied_display?: string;
  occupied_emoji?: string;
  show_buyer_names?: boolean;
  status?: RaffleStatus;
};

export async function updateRaffle(id: string, patch: RafflePatch) {
  const token = await requireAdminToken();
  if (!token) return { ok: false, error: "Sin acceso." };
  const supabase = await authedClient(token);

  const payload: RafflePatch & {
    updated_at: string;
    winning_numbers?: number[];
    drawn_at?: string | null;
  } = { ...patch, updated_at: new Date().toISOString() };

  // Al reabrir una rifa finalizada, limpiar el ganador anterior.
  if (patch.status === "active") {
    const { data: current } = await supabase
      .from("raffles")
      .select("status")
      .eq("id", id)
      .maybeSingle();
    if (current?.status === "finished") {
      payload.winning_numbers = [];
      payload.drawn_at = null;
    }
  }

  const { error } = await supabase.from("raffles").update(payload).eq("id", id);
  revalidatePath("/admin/rifas");
  revalidatePath("/rifas");
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function resizeRaffleNumbers(raffleId: string, total: number) {
  const token = await requireAdminToken();
  if (!token) return { ok: false, error: "Sin acceso." };
  if (!Number.isInteger(total) || total < 1 || total > 100000) {
    return { ok: false, error: "Cantidad inválida." };
  }
  const supabase = await authedClient(token);

  const { data: current } = await supabase
    .from("raffles")
    .select("total_numbers")
    .eq("id", raffleId)
    .single();
  if (!current) return { ok: false, error: "No existe la rifa." };

  if (total > current.total_numbers) {
    const { error } = await supabase.rpc("create_raffle_numbers", {
      p_raffle_id: raffleId,
      p_from: current.total_numbers + 1,
      p_to: total,
    });
    if (error) return { ok: false, error: error.message };
  } else if (total < current.total_numbers) {
    const { data: occupied } = await supabase
      .from("raffle_numbers")
      .select("number")
      .eq("raffle_id", raffleId)
      .neq("status", "available")
      .gt("number", total)
      .limit(1);
    if (occupied && occupied.length > 0) {
      return {
        ok: false,
        error: `Hay números ocupados por encima de ${total}. No se puede reducir.`,
      };
    }

    const { error } = await supabase
      .from("raffle_numbers")
      .delete()
      .eq("raffle_id", raffleId)
      .eq("status", "available")
      .gt("number", total);
    if (error) return { ok: false, error: error.message };
  }

  const { error: updateError } = await supabase
    .from("raffles")
    .update({ total_numbers: total, updated_at: new Date().toISOString() })
    .eq("id", raffleId);
  if (updateError) return { ok: false, error: updateError.message };

  revalidatePath("/admin/rifas");
  revalidatePath("/rifas");
  return { ok: true };
}

export type DrawWinner = { number: number; buyer_name: string | null };

export async function deleteRaffle(raffleId: string): Promise<{
  ok: boolean;
  error?: string;
}> {
  // 1) Verificar primero la sesión del administrador.
  const token = await requireAdminToken();
  if (!token) return { ok: false, error: "Sin acceso." };

  // 2) Usar el cliente admin de servidor (service_role) para TODAS las
  //    operaciones de borrado. La service_role bypassea RLS y, en Supabase,
  //    tiene GRANTs en todas las tablas del schema public por defecto.
  //    La service_role_key NUNCA se expone al cliente (solo servidor).
  let admin: ReturnType<typeof createAdminClient>;
  try {
    admin = createAdminClient();
  } catch {
    return {
      ok: false,
      error:
        "Falta o no es válida la clave de servicio (SUPABASE_SERVICE_ROLE_KEY) en el servidor. Copia la clave secreta (service_role) desde Supabase → Project Settings → API Keys y reinicia.",
    };
  }

  // 3) Liberar TODAS las dependencias hijas en orden seguro (sin tocar SQL).
  //    Referencias FK hacia raffle_numbers(id) y raffles(id):
  //      a) reservation_items.raffle_number_id → raffle_numbers(id)
  //         ON DELETE RESTRICT  ← BLOQUEA el delete de raffle_numbers.
  //         Además hay un CHECK constraint (reservation_items_kind_ref) que
  //         exige raffle_number_id NOT NULL cuando kind='raffle_number',
  //         así que NO se puede setear a null: hay que BORRAR esos ítems.
  //         Las reservations y payment_proofs NO se tocan → historial intacto.
  //      b) reservation_items.raffle_id → raffles(id) ON DELETE SET NULL
  //         (no bloquea; queda null tras borrar la rifa).
  //      c) publication_posts.raffle_id → raffles(id) ON DELETE SET NULL
  //         (no bloquea).
  //    No existen triggers BEFORE DELETE ni tabla raffle_winners en el esquema.
  const { data: numberIds } = await admin
    .from("raffle_numbers")
    .select("id")
    .eq("raffle_id", raffleId);

  if (numberIds && numberIds.length > 0) {
    const ids = numberIds.map((n) => n.id);

    // Borrar los reservation_items de tipo raffle_number que referencian
    // los números de esta rifa. Es necesario porque el CHECK constraint
    // impide setear raffle_number_id = null cuando kind = 'raffle_number'.
    // Las reservations y comprobantes se conservan (no se borran).
    const { error: itemsError } = await admin
      .from("reservation_items")
      .delete()
      .in("raffle_number_id", ids);
    if (itemsError) {
      // Log del servidor con el detalle exacto para diagnosticar.
      console.error("[deleteRaffle] reservation_items DELETE falló:", {
        code: itemsError.code,
        message: itemsError.message,
        details: itemsError.details,
        hint: itemsError.hint,
      });
      return {
        ok: false,
        error:
          `No se pudieron liberar los ítems de reserva vinculados. ` +
          `${itemsError.message}` +
          (itemsError.hint ? ` (sugerencia: ${itemsError.hint})` : ""),
      };
    }
  }

  // 4) Ahora sí, eliminar los números de la rifa (ya sin FK que los bloquee).
  const { error: numbersError } = await admin
    .from("raffle_numbers")
    .delete()
    .eq("raffle_id", raffleId);
  if (numbersError) {
    console.error("[deleteRaffle] raffle_numbers DELETE falló:", {
      code: numbersError.code,
      message: numbersError.message,
      details: numbersError.details,
      hint: numbersError.hint,
    });
    return {
      ok: false,
      error: `No se pudieron eliminar los números de la rifa. ${numbersError.message}`,
    };
  }

  // 5) Finalmente, eliminar la rifa. reservation_items.raffle_id y
  //    publication_posts.raffle_id son ON DELETE SET NULL, así que no
  //    bloquean y conservan las reservas/publicaciones.
  const { error: raffleError } = await admin
    .from("raffles")
    .delete()
    .eq("id", raffleId);
  if (raffleError) {
    console.error("[deleteRaffle] raffles DELETE falló:", {
      code: raffleError.code,
      message: raffleError.message,
      details: raffleError.details,
      hint: raffleError.hint,
    });
    return {
      ok: false,
      error: `No se pudo eliminar la rifa. ${raffleError.message}`,
    };
  }

  revalidatePath("/admin/rifas");
  revalidatePath("/rifas");
  revalidatePath("/admin");
  return { ok: true };
}

export async function drawRaffleWinners(
  raffleId: string,
  winners: number,
): Promise<{ ok: boolean; error?: string; winners?: DrawWinner[] }> {
  const token = await requireAdminToken();
  if (!token) return { ok: false, error: "Sin acceso." };
  if (!Number.isInteger(winners) || winners < 1 || winners > 100) {
    return { ok: false, error: "Cantidad de ganadores inválida." };
  }

  const supabase = await authedClient(token);
  const { data, error } = await supabase.rpc("draw_raffle_winners", {
    p_raffle_id: raffleId,
    p_winners: winners,
  });

  if (error) return { ok: false, error: error.message };

  const rows = (Array.isArray(data) ? data : []) as DrawWinner[];
  revalidatePath("/admin/rifas");
  revalidatePath("/rifas");
  return { ok: true, winners: rows };
}

export async function getReservationProofUrl(reservationId: string) {
  if (!(await requireAdminToken())) return null;
  const admin = createAdminClient();
  const { data } = await admin
    .from("payment_proofs")
    .select("storage_path")
    .eq("reservation_id", reservationId)
    .order("uploaded_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!data?.storage_path) return null;
  const { data: signed } = await admin.storage
    .from("comprobantes")
    .createSignedUrl(data.storage_path, 60 * 30);
  return signed?.signedUrl ?? null;
}

export async function uploadPrizeImage(file: File) {
  if (!(await requireAdminToken())) return { ok: false, error: "Sin acceso." };
  if (!file || typeof file.arrayBuffer !== "function") {
    return { ok: false, error: "Falta la imagen." };
  }
  if (file.size > 5 * 1024 * 1024) {
    return { ok: false, error: "La imagen supera los 5 MB." };
  }
  const ext =
    file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const admin = createAdminClient();
  const path = `rifas/${crypto.randomUUID()}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  const { error } = await admin.storage
    .from("catalogo")
    .upload(path, buffer, { contentType: file.type, upsert: false });
  if (error) return { ok: false, error: error.message };
  const { data } = admin.storage.from("catalogo").getPublicUrl(path);
  return { ok: true, url: data.publicUrl };
}

export type CreateRaffleState = { error: string | null };

function safeHex(value: string, fallback: string): string {
  const clean = value.trim();
  return /^#[0-9a-f]{6}$/i.test(clean) ? clean.toUpperCase() : fallback;
}

export async function createRaffle(
  _previous: CreateRaffleState,
  formData: FormData,
): Promise<CreateRaffleState> {
  const token = await requireAdminToken();
  if (!token) return { error: "Sin acceso." };

  const text = (key: string) => String(formData.get(key) ?? "").trim();
  const price = Number(formData.get("price") ?? 0);
  const total = Number(formData.get("total") ?? 25);
  const columns = Number(formData.get("columns") ?? 10);
  const winnersCount = Number(formData.get("winnersCount") ?? 1);
  const drawAt = text("drawAt");

  if (text("title").length < 2) return { error: "Escribe un título." };
  if (!Number.isFinite(price) || price < 0) return { error: "Precio inválido." };
  if (!Number.isInteger(total) || total < 1 || total > 100000) {
    return { error: "Cantidad de números inválida." };
  }
  if (!Number.isInteger(winnersCount) || winnersCount < 1 || winnersCount > 100) {
    return { error: "Cantidad de ganadores inválida." };
  }

  const supabase = await authedClient(token);
  const { data, error } = await supabase
    .from("raffles")
    .insert({
      title: text("title"),
      description: text("description") || null,
      price_per_number: price,
      total_numbers: total,
      draw_at: drawAt ? new Date(drawAt).toISOString() : null,
      product_id: text("productId") || null,
      prize_image_url: text("prizeImageUrl") || null,
      card_bg: safeHex(text("cardBg"), "#FFF8FA"),
      accent: safeHex(text("accent"), "#D4AF37"),
      available_color: safeHex(text("availableColor"), "#FFFFFF"),
      reserved_color: safeHex(text("reservedColor"), "#F7D6E0"),
      paid_color: safeHex(text("paidColor"), "#C2185B"),
      winners_count: winnersCount,
      columns_count: Number.isFinite(columns) ? columns : 10,
      occupied_display: text("occupiedDisplay") || "emoji",
      occupied_emoji: text("occupiedEmoji") || "💖",
      show_buyer_names: formData.get("showBuyerNames") === "on",
      status: "active",
    })
    .select("id")
    .single();

  if (error) return { error: error.message };

  const id = data?.id;
  if (id) {
    const generated = await supabase.rpc("create_raffle_numbers", {
      p_raffle_id: id,
      p_from: 1,
      p_to: total,
    });
    if (generated.error) return { error: generated.error.message };
  }

  revalidatePath("/admin/rifas");
  revalidatePath("/rifas");
  return { error: null };
}

export async function setRaffleNumberBuyer(
  raffleId: string,
  number: number,
  name: string,
  phone: string,
  status: "reserved" | "paid",
) {
  const token = await requireAdminToken();
  if (!token) return { ok: false, error: "Sin acceso." };
  const cleanName = name.trim();
  if (cleanName.length < 2) return { ok: false, error: "Escribe el nombre." };

  const supabase = await authedClient(token);
  const { error } = await supabase
    .from("raffle_numbers")
    .update({
      buyer_name: cleanName,
      buyer_phone: phone.trim() || null,
      status,
      paid_at: status === "paid" ? new Date().toISOString() : null,
      reservation_id: null,
      updated_at: new Date().toISOString(),
    })
    .eq("raffle_id", raffleId)
    .eq("number", number)
    .eq("status", "available");

  revalidatePath("/admin/rifas");
  revalidatePath("/rifas");
  revalidatePath("/admin");
  return error ? { ok: false, error: error.message } : { ok: true };
}