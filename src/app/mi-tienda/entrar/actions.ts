"use server";

import { redirect } from "next/navigation";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { getPublicEnv } from "@/lib/env";

export type LoginState = {
  error: string | null;
};

export async function entrar(
  _previous: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Escribe tu correo y tu clave." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.user) {
    return { error: "No pudimos entrar. Revisa tu correo y tu clave." };
  }

  // Verifica admin con el token del usuario (PostgREST autenticado), sin
  // depender de que la cookie de sesión se propague en el server action.
  // Usa la función is_admin() (SECURITY DEFINER) porque el rol authenticated
  // no tiene GRANT de SELECT directo sobre admin_users.
  let hasAccess = false;
  const token = data.session?.access_token;
  if (token) {
    const { url, anonKey } = getPublicEnv();
    const authed = createSupabaseClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
    const { data: isAdmin } = await authed.rpc("is_admin");
    hasAccess = isAdmin === true;
  } else {
    const { data: isAdmin } = await supabase.rpc("is_admin");
    hasAccess = isAdmin === true;
  }

  if (!hasAccess) {
    await supabase.auth.signOut();
    return { error: "Esta cuenta no tiene acceso a Mi tienda." };
  }

  redirect("/admin");
}