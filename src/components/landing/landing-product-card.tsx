"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { ProductImage } from "@/components/store/product-image";
import { ProductQuickView } from "@/components/store/product-quick-view";
import { formatBs } from "@/lib/format";
import { isSoldOut, productBadge, type Product } from "@/lib/products";
import type { StoreSettings } from "@/lib/settings";

type LandingProductCardProps = {
  product: Product;
  categoryName?: string | null;
  settings: StoreSettings;
  priority?: boolean;
  variant?: "card" | "feature";
};

function badgeClasses(product: Product): string {
  if (product.availability === "made_to_order") {
    return "badge-strong";
  }
  if (isSoldOut(product)) {
    return "border border-foreground/20 bg-foreground text-background";
  }
  return "badge-soft";
}

export function LandingProductCard({
  product,
  categoryName,
  settings,
  priority = false,
  variant = "card",
}: LandingProductCardProps) {
  const [open, setOpen] = useState(false);
  const badge = productBadge(product);
  const isFeature = variant === "feature";

  return (
    <>
      <article
        className={
          isFeature
            ? "flex h-full flex-col rounded-[1.5rem] border border-primary/25 bg-surface p-4 shadow-soft"
            : "surface-raised flex h-full flex-col rounded-[1.25rem] p-3"
        }
      >
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={`Ver ${product.name}`}
          className={`group product-media-tone relative w-full overflow-hidden ${
            isFeature
              ? "aspect-[4/3] rounded-xl"
              : "aspect-[200/240] rounded-lg"
          }`}
        >
          <ProductImage
            src={product.images[0] ?? null}
            alt={product.name}
            priority={priority}
            sizes={isFeature ? "(max-width: 1024px) 100vw, 40vw" : "(max-width: 768px) 72vw, 25vw"}
            className="transition-transform duration-[900ms] ease-out group-hover:scale-[1.04]"
          />

          {badge ? (
            <span
              className={`absolute left-2.5 top-2.5 rounded-full px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.12em] ${badgeClasses(product)}`}
            >
              {badge}
            </span>
          ) : null}
        </button>

        <div className="mt-4 flex flex-1 flex-col">
          <p className="text-[9px] uppercase tracking-[0.24em] text-primary">
            {categoryName ?? "WePink"}
          </p>

          <h3 className="product-title mt-1 text-sm font-medium leading-snug text-foreground">
            {product.name}
          </h3>

          {product.description ? (
            <p
              className={`mt-1.5 text-xs leading-relaxed text-muted ${
                isFeature ? "line-clamp-3" : "line-clamp-2"
              }`}
            >
              {product.description}
            </p>
          ) : null}

          <div className="mt-auto flex items-end justify-between gap-3 pt-4">
            <span className="text-sm font-semibold text-primary">
              {formatBs(product.price)}
            </span>

            {isFeature ? (
              <button
                type="button"
                onClick={() => setOpen(true)}
                className="btn-primary inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition hover:opacity-95 active:scale-[0.99]"
              >
                Comprar ahora
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setOpen(true)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary underline decoration-primary/60 decoration-1 underline-offset-4 transition hover:decoration-primary"
              >
                Comprar ahora
                <ArrowRight className="h-3 w-3" aria-hidden />
              </button>
            )}
          </div>
        </div>
      </article>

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
