"use client";

import { useState } from "react";
import type { Product } from "@/lib/products";
import { AdminProductCard } from "./admin-product-card";

type Filter = "activos" | "ocultos" | "todos";

const FILTERS: { key: Filter; label: string }[] = [
  { key: "activos", label: "Activos" },
  { key: "ocultos", label: "Ocultos" },
  { key: "todos", label: "Todos" },
];

export function ProductsGrid({
  products,
  categoryNames,
}: {
  products: Product[];
  categoryNames: Record<string, string>;
}) {
  const [filter, setFilter] = useState<Filter>("activos");

  const visible = products.filter((product) =>
    filter === "todos"
      ? true
      : filter === "activos"
        ? product.is_active
        : !product.is_active,
  );

  return (
    <div className="space-y-3">
      <div className="flex gap-1.5">
        {FILTERS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setFilter(item.key)}
            className={`h-9 rounded-full px-3.5 text-xs font-semibold transition active:scale-95 ${
              filter === item.key
                ? "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]"
                : "border border-border bg-surface text-muted"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border bg-surface/70 px-5 py-10 text-center text-sm text-muted">
          No hay productos en esta vista.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((product) => (
            <AdminProductCard
              key={product.id}
              product={product}
              categoryName={
                product.category_id
                  ? categoryNames[product.category_id] ?? null
                  : null
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}