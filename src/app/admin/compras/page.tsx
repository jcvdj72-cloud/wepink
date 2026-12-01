import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { PurchaseForm } from "@/components/admin/purchase-form";
import { formatBs } from "@/lib/format";

export const instant = false;

export default async function ComprasPage() {
  await connection();

  const supabase = await createClient();
  const { data } = await supabase
    .from("products")
    .select("id, name, stock, price")
    .eq("is_active", true)
    .order("name");

  const products = (data ?? []).map((p) => ({
    id: p.id,
    name: p.name,
    stock: Number(p.stock) || 0,
    price: Number(p.price) || 0,
  }));

  const { data: purchaseData } = await supabase
    .from("purchases")
    .select("id, quantity, cost, note, created_at, product_id")
    .order("created_at", { ascending: false })
    .limit(100);

  const { data: productNames } = await supabase
    .from("products")
    .select("id, name");

  const nameById = new Map<string, string>(
    (productNames ?? []).map((p) => [p.id, p.name]),
  );

  const purchases = (purchaseData ?? []).map((row) => ({
    id: row.id as string,
    quantity: Number(row.quantity) || 0,
    cost: Number(row.cost) || 0,
    productName: nameById.get(row.product_id as string) ?? "Producto eliminado",
  }));

  const totalInvested = purchases.reduce((sum, p) => sum + p.cost, 0);

  return (
    <div className="space-y-5">
      <section>
        <p className="text-[11px] uppercase tracking-[0.28em] text-muted">
          Inversiones
        </p>
        <h1 className="mt-1 font-display text-3xl text-foreground">
          Registrar compra / producto
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Elige si el producto ya existe o si es una presentación nueva. Así
          llevas el control de lo que inviertes sin confusiones.
        </p>
      </section>

      <PurchaseForm products={products} />

      <section className="rounded-2xl border border-border bg-surface p-4">
        <h2 className="text-sm font-semibold text-foreground">
          Inversiones registradas
        </h2>
        {purchases.length === 0 ? (
          <p className="mt-2 text-sm text-muted">Todavía no hay inversiones.</p>
        ) : (
          <>
            <ul className="mt-3 space-y-2">
              {purchases.map((purchase) => (
                <li
                  key={purchase.id}
                  className="rounded-xl border border-border bg-background px-4 py-3"
                >
                  <p className="text-sm font-medium text-foreground">
                    {purchase.productName}
                  </p>
                  <p className="text-xs text-muted">
                    {purchase.quantity} unidades
                  </p>
                  <p className="mt-1 text-sm font-semibold text-foreground">
                    Inversión: {formatBs(purchase.cost)}
                  </p>
                </li>
              ))}
            </ul>
            <p className="mt-3 border-t border-border pt-3 text-sm font-semibold text-foreground">
              Inversión total: {formatBs(totalInvested)}
            </p>
          </>
        )}
      </section>
    </div>
  );
}
