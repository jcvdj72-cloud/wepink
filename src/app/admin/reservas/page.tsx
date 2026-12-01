import { connection } from "next/server";
import { ChevronRight, MessageCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { ReservationsList } from "@/components/admin/reservations-list";
import { ManualReservationForm } from "@/components/admin/manual-reservation-form";

export const instant = false;

export default async function AdminReservasPage() {
  await connection();

  const supabase = await createClient();

  // Paralelizar: expirar reservas + listar reservas + productos.
  // Antes eran secuenciales (3 round-trips); ahora 2 en paralelo tras el RPC.
  await supabase.rpc("expire_reservations");

  const [reservationsResult, productsResult] = await Promise.all([
    supabase
      .from("reservations")
      .select("*, reservation_items(*), payment_proofs(*)")
      .neq("origin", "raffle")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("products")
      .select("id,name,price,stock,availability")
      .eq("is_active", true)
      .order("name"),
  ]);

  const data = reservationsResult.data;
  const products = productsResult.data;

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[11px] uppercase tracking-[0.28em] text-muted">
          Pedidos
        </p>
        <h1 className="mt-1 font-display text-3xl text-foreground">
          Reservas
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          Revisa el comprobante y confirma el pago. Entregar es una acción
          aparte.
        </p>
      </div>

      <details className="group overflow-hidden rounded-2xl border-2 border-primary/40 bg-surface shadow-[0_14px_30px_-18px_var(--primary)] transition-shadow open:shadow-[0_18px_40px_-20px_var(--primary)]">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 bg-primary/10 p-4 transition-colors group-open:border-b-2 group-open:border-primary/30 hover:bg-primary/15 [&::-webkit-details-marker]:hidden">
          <span className="flex min-w-0 items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-white shadow-sm">
              <MessageCircle className="h-5 w-5" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-bold text-foreground">
                Registrar reserva por WhatsApp
              </span>
              <span className="block truncate text-xs text-muted">
                Añade una venta o reserva tomada por WhatsApp.
              </span>
            </span>
          </span>
          <ChevronRight
            className="h-5 w-5 shrink-0 text-primary transition-transform duration-200 group-open:rotate-90"
            aria-hidden
          />
        </summary>
        <div className="border-t border-border/70 p-4 pt-3">
          <ManualReservationForm
            products={
              (products ?? []).map((p) => ({
                id: p.id,
                name: p.name,
                price: p.price,
                stock: p.stock,
                availability: p.availability,
              })) as { id: string; name: string; price: number; stock: number; availability: string }[]
            }
          />
        </div>
      </details>

      <ReservationsList
        reservations={(data ?? []) as unknown as ReservationRow[]}
      />
    </div>
  );
}

export type ReservationRow = {
  id: string;
  code: string;
  customer_name: string;
  customer_phone: string;
  status: string;
  total: number;
  created_at: string;
  reservation_items: {
    id: string;
    description: string;
    quantity: number;
    unit_price: number;
  }[];
  payment_proofs: { id: string; storage_path: string }[];
};