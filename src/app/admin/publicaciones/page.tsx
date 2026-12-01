import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getStoreSettings } from "@/lib/settings";
import { PublicationGenerator } from "@/components/admin/publication-generator";
import type { BoardRaffle } from "@/components/store/raffle-board";

export const instant = false;

type ProductOption = {
  id: string;
  name: string;
  price: number;
  availability: string;
  images: string[];
};

export default async function AdminPublicacionesPage() {
  await connection();

  const supabase = await createClient();
  const settings = await getStoreSettings();

  const [productsResult, rafflesResult] = await Promise.all([
    supabase
      .from("products")
      .select("id,name,price,availability,images")
      .eq("is_active", true)
      .order("name"),
    supabase
      .from("public_raffle_board")
      .select("*")
      .eq("status", "active")
      .order("draw_at", { ascending: true }),
  ]);

  const products = (productsResult.data ?? []) as ProductOption[];
  const raffles = (rafflesResult.data ?? []) as unknown as BoardRaffle[];

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[11px] uppercase tracking-[0.28em] text-muted">
          Promociones
        </p>
        <h1 className="mt-1 font-display text-3xl text-foreground">
          Publicaciones
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          Elige modo y formato, ajusta la fecha y descarga la imagen para tu
          estado.
        </p>
      </div>

      <PublicationGenerator
        products={products}
        raffles={raffles}
        whatsapp={settings.whatsapp}
        storeName={settings.storeName}
      />
    </div>
  );
}