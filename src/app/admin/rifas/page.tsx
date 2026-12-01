import { connection } from "next/server";
import { Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { RaffleCard } from "@/components/admin/raffle-card";
import { CreateRaffleForm } from "@/components/admin/create-raffle-form";

export const instant = false;

export default async function AdminRifasPage() {
  await connection();

  const supabase = await createClient();

  const [rafflesResult, numbersResult, productsResult] = await Promise.all([
    supabase
      .from("raffles")
      .select(
        "id,title,description,rules,image_url,prize_image_url,product_id,price_per_number,total_numbers,draw_at,status,show_buyer_names,occupied_display,occupied_emoji,columns_count,card_bg,accent,available_color,reserved_color,paid_color,winners_count,winning_numbers,drawn_at",
      )
      .order("created_at", { ascending: false }),
    supabase
      .from("raffle_numbers")
      .select("id,raffle_id,number,status,buyer_name,buyer_phone,reservation_id")
      .order("number"),
    supabase.from("products").select("id,name,images").eq("is_active", true).order("name"),
  ]);

  const raffles = (rafflesResult.data ?? []) as unknown as Parameters<
    typeof RaffleCard
  >[0]["raffle"][];
  const numbers = (numbersResult.data ?? []) as unknown as { id: string; raffle_id: string; number: number; status: string; buyer_name: string | null; buyer_phone: string | null; reservation_id: string | null }[];
  const products = ((productsResult.data ?? []) as unknown as { id: string; name: string; images: string[] }[]).map(
    (p) => ({ id: p.id, name: p.name, image_url: p.images?.[0] ?? null }),
  );

  const byRaffle = new Map<string, typeof numbers>();
  for (const n of numbers) {
    const list = byRaffle.get(n.raffle_id) ?? [];
    list.push(n);
    byRaffle.set(n.raffle_id, list);
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[11px] uppercase tracking-[0.28em] text-muted">Sorteos</p>
        <h1 className="mt-1 font-display text-3xl text-foreground">Rifas</h1>
        <p className="mt-1.5 text-sm text-muted">
          Personaliza cada rifa, redimensiona la cartilla y gestiona pagos.
        </p>
      </div>

      {raffles.length === 0 ? (
        <CreateRaffleForm products={products.map((p) => ({ id: p.id, name: p.name }))} />
      ) : (
        <>
          <details className="group overflow-hidden rounded-2xl border-2 border-primary/40 bg-surface shadow-[0_14px_30px_-18px_var(--primary)] transition-shadow open:shadow-[0_18px_40px_-20px_var(--primary)]">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 bg-primary/10 p-4 transition-colors group-open:border-b-2 group-open:border-primary/30 hover:bg-primary/15 [&::-webkit-details-marker]:hidden">
              <span className="flex min-w-0 items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-white shadow-sm">
                  <Plus className="h-5 w-5" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-foreground">
                    Crear rifa
                  </span>
                  <span className="block truncate text-xs text-muted">
                    Arma una cartilla nueva con premio y precio.
                  </span>
                </span>
              </span>
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-primary/30 text-primary transition-transform duration-200 group-open:rotate-45">
                <Plus className="h-4 w-4" aria-hidden />
              </span>
            </summary>
            <div className="p-4">
              <CreateRaffleForm products={products.map((p) => ({ id: p.id, name: p.name }))} />
            </div>
          </details>

          <div className="space-y-3">
            {raffles.map((raffle) => (
              <RaffleCard
                key={raffle.id}
                raffle={raffle}
                numbers={byRaffle.get(raffle.id) ?? []}
                products={products}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}