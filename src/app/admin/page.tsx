import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getEarnings } from "@/lib/earnings";
import { EarningsCard } from "@/components/admin/earnings-card";
import { ExpenseQuickAdd } from "@/components/admin/expense-quick-add";
import {
  ProductsInvestmentsTile,
  QuickAccessLink,
} from "@/components/admin/quick-access-card";

export const instant = false;

export default async function AdminHome() {
  await connection();

  const supabase = await createClient();
  const earnings = await getEarnings();

  const [products, reservations, raffles] = await Promise.all([
    supabase
      .from("products")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true),
    supabase
      .from("reservations")
      .select("id", { count: "exact", head: true })
      .in("status", ["new", "pending_payment", "proof_sent"])
      .neq("origin", "raffle"),
    supabase
      .from("raffles")
      .select("id", { count: "exact", head: true })
      .eq("status", "active"),
  ]);

  return (
    <div className="space-y-6">
      <section>
        <h1 className="font-display text-3xl text-foreground">
          Hola, María
        </h1>
      </section>

      <section>
        <div className="grid grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-4">
          <ProductsInvestmentsTile
            count={products.count ?? 0}
          />
          <QuickAccessLink
            href="/admin/reservas"
            iconKey="reservations"
            title="Reservas"
            detail="Revisar"
            count={reservations.count ?? 0}
            accent="rose"
          />
          <QuickAccessLink
            href="/admin/rifas"
            iconKey="raffles"
            title="Rifas"
            detail="Gestionar"
            count={raffles.count ?? 0}
            accent="rose"
          />
          <QuickAccessLink
            href="/admin/publicaciones"
            iconKey="posts"
            title="Publicaciones"
            detail="Crear publicación"
            accent="soft"
          />
          <ExpenseQuickAdd variant="tile" />
          <QuickAccessLink
            href="/admin/ajustes"
            iconKey="settings"
            title="Ajustes"
            detail="Configurar mi tienda"
            accent="muted"
          />
        </div>
      </section>

      <EarningsCard earnings={earnings} />
    </div>
  );
}
