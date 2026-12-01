import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { Category, Product } from "@/lib/products";
import { ProductsGrid } from "@/components/admin/products-grid";
import { PurchaseForm } from "@/components/admin/purchase-form";

export const instant = false;

export default async function AdminProductosPage() {
  await connection();

  const supabase = await createClient();

  const [productsResult, categoriesResult] = await Promise.all([
    supabase
      .from("products")
      .select("*")
      .order("sort_order")
      .order("name"),
    supabase
      .from("categories")
      .select("*")
      .eq("is_active", true)
      .order("sort_order"),
  ]);

  const products = (productsResult.data ?? []) as Product[];
  const categories = (categoriesResult.data ?? []) as Category[];
  const categoryNames = new Map(
    categories.map((category) => [category.id, category.name]),
  );

  const purchaseProducts = products.map((p) => ({
    id: p.id,
    name: p.name,
    stock: Number(p.stock) || 0,
    price: Number(p.price) || 0,
  }));

  return (
    <div className="space-y-5">
      <div>
        <div>
          <p className="text-[11px] uppercase tracking-[0.28em] text-muted">
            Catálogo
          </p>
          <h1 className="mt-1 font-display text-3xl text-foreground">
            Productos
          </h1>
        </div>
      </div>

      <section className="space-y-3">
        <div>
          <h2 className="font-display text-lg text-foreground">
            Registrar compra / producto
          </h2>
          <p className="mt-0.5 text-sm text-muted">
            Usa el mismo flujo de Inversiones para sumar unidades o dar de alta
            un producto nuevo.
          </p>
        </div>
        <PurchaseForm products={purchaseProducts} />
      </section>

      {products.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border bg-surface/70 px-5 py-10 text-center text-sm text-muted">
          Aún no hay productos. Crea el primero arriba.
        </p>
      ) : (
        <ProductsGrid
          products={products}
          categoryNames={Object.fromEntries(categoryNames)}
        />
      )}
    </div>
  );
}
