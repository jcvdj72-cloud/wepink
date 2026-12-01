"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import type { Product } from "@/lib/products";
import { isSoldOut, productBadge } from "@/lib/products";
import type { StoreSettings, ThemeStyle } from "@/lib/settings";
import { themeStyle } from "@/lib/settings";
import { formatBs } from "@/lib/format";
import { whatsappLink } from "@/lib/whatsapp";
import { ProductGallery } from "./product-gallery";
import { ReserveButton } from "./reserve-button";

export function ProductQuickView({
  product,
  categoryName,
  settings,
  onClose,
}: {
  product: Product;
  categoryName?: string | null;
  settings: StoreSettings;
  onClose: () => void;
}) {
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  if (typeof document === "undefined") return null;

  const soldOut = isSoldOut(product);
  const badge = productBadge(product);

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/45 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        style={themeStyle(settings.theme) as ThemeStyle}
        className="animate-float-in relative flex max-h-[92dvh] w-full max-w-lg flex-col overflow-y-auto overscroll-contain rounded-t-[1.75rem] border border-border bg-surface shadow-soft sm:rounded-[1.75rem]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface/90 text-muted backdrop-blur active:scale-95"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>

        <ProductGallery images={product.images} name={product.name} />

        <div className="space-y-3 p-4">
          <div>
            {categoryName ? (
              <p className="text-[10px] uppercase tracking-[0.18em] text-muted">
                {categoryName}
              </p>
            ) : null}
            <h2 className="font-display text-2xl leading-tight text-foreground">
              {product.name}
            </h2>
            <div className="mt-1 flex items-center gap-2">
              <span className="text-lg font-semibold text-foreground">
                {formatBs(product.price)}
              </span>
              {badge ? (
                <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary">
                  {badge}
                </span>
              ) : null}
            </div>
          </div>

          {product.description ? (
            <p className="text-sm leading-relaxed text-muted">
              {product.description}
            </p>
          ) : null}

          {soldOut ? (
            <a
              href={whatsappLink(
                settings.whatsapp,
                `Hola, me interesa ${product.name} (Bs. ${product.price}). ¿Cuándo vuelve?`,
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] text-base font-semibold text-white"
            >
              Consultar por WhatsApp
            </a>
          ) : (
            <ReserveButton
              product={{
                id: product.id,
                name: product.name,
                price: product.price,
                availability: product.availability,
              }}
              settings={settings}
            />
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}