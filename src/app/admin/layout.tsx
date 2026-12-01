import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getStoreSettings, themeStyle } from "@/lib/settings";
import { AdminHeader } from "@/components/admin/admin-header";

export const metadata: Metadata = {
  title: "Panel",
};

export const instant = false;

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/mi-tienda/entrar");

  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/mi-tienda/entrar?error=sin-acceso");

  await supabase.rpc("expire_reservations");

  const settings = await getStoreSettings();

  return (
    <div
      style={themeStyle(settings.theme)}
      className="flex min-h-dvh flex-col bg-background text-foreground"
    >
      <AdminHeader storeName={settings.storeName} />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">
        {children}
      </main>
    </div>
  );
}
