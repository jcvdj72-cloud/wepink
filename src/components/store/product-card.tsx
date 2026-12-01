"use client";

import { useState } from "react";
import { formatBs } from "@/lib/format";
import { isSoldOut, productBadge, type Product } from "@/lib/products";
import type { StoreSettings } from "@/lib/settings";
import { ProductImage } from "./product-image";
import { ProductQuickView } from "./product-quick-view";

type ProductCardProps = {
  product: Product;
  categoryName?: string | null;
  priority?: boolean;
  settings: StoreSettings;
};

function badgeClasses(product: Product): string {
  if (product.availability === "made_to_order") {
    return "bg-primary text-white ring-1 ring-inset ring-foreground/15";
  }
  if (isSoldOut(product)) {
    return "bg-foreground/85 text-white";
  }
  return "bg-surface/95 text-foreground ring-1 ring-inset ring-foreground/15";
}

export function ProductCard({
  product,
  categoryName,
  priority = false,
  settings,
}: ProductCardProps) {
  const [open, setOpen] = useState(false);
  const badge = productBadge(product);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group flex w-full flex-col overflow-hidden rounded-2xl border border-border bg-surface text-left shadow-soft press transition hover:border-primary/50"
      >
        <div className="relative aspect-square w-full overflow-hidden bg-primarySoft/25">
          <ProductImage
            src={product.images[0] ?? null}
            alt={product.name}
            priority={priority}
            className="transition duration-500 group-hover:scale-[1.03]"
          />

          {badge ? (
            <span
              className={`absolute left-2.5 top-2.5 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide ${badgeClasses(product)}`}
            >
              {badge}
            </span>
          ) : null}

          {product.availability === "made_to_order" ? (
            <span className="absolute inset-x-0 bottom-0 bg-primary/90 px-3 py-1.5 text-center text-[9px] uppercase tracking-[0.18em] text-white">
              Se prepara a pedido
            </span>
          ) : null}
        </div>

        <div className="flex flex-1 flex-col p-3.5">
          {categoryName ? (
            <p className="text-[10px] uppercase tracking-[0.18em] text-muted">
              {categoryName}
            </p>
          ) : null}
          <h3 className="mt-0.5 line-clamp-2 text-sm font-medium leading-snug text-foreground">
            {product.name}
          </h3>
          <p className="mt-auto pt-2 text-base font-bold text-primary">
            {formatBs(product.price)}
          </p>
        </div>
      </button>

      {open ? (
        <ProductQuickView
          product={product}
          categoryName={categoryName}
          settings={settings}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}