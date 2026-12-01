"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, MessageCircle } from "lucide-react";
import { ProductQuickView } from "@/components/store/product-quick-view";
import type { Product } from "@/lib/products";
import type { StoreSettings } from "@/lib/settings";
import { ParallaxMedia } from "./parallax-media";
import { Reveal } from "./reveal";

type TextMediaProps = {
  product: Product | null;
  categoryName?: string | null;
  settings: StoreSettings;
  whatsappUrl: string;
  textMediaImage?: string | null;
};

export function TextMedia({
  product,
  categoryName,
  settings,
  whatsappUrl,
  textMediaImage,
}: TextMediaProps) {
  const [open, setOpen] = useState(false);

  return (
    <section className="section-wash relative overflow-hidden px-4 py-16 sm:px-8 sm:py-24">
      <div
        aria-hidden
        className="halo-rose pointer-events-none absolute inset-0"
      />

      <div className="relative mx-auto grid w-full max-w-6xl items-center gap-9 lg:grid-cols-2 lg:gap-14">
        <Reveal variant="rise" className="order-2 lg:order-1">
          <p className="eyebrow">Hecho para ti</p>
          <h2 className="editorial-serif mt-3 text-3xl leading-tight text-foreground sm:text-[2.6rem]">
            Cuando algo se prepara a pedido, se siente distinto
          </h2>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-muted sm:text-base">
            Algunos productos se preparan especialmente para ti. Reservas,
            elegimos juntas los detalles y coordinamos la entrega por WhatsApp,
            con la calma que merece tu rutina.
          </p>

          <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
            {product ? (
              <button
                type="button"
                onClick={() => setOpen(true)}
                className="btn-primary inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold transition hover:opacity-95 active:scale-[0.99]"
              >
                Reservar por encargo
                <ArrowRight className="h-4 w-4" aria-hidden />
              </button>
            ) : (
              <Link
                href="/catalogo#por-encargo"
                className="btn-primary inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold transition hover:opacity-95 active:scale-[0.99]"
              >
                Ver encargos
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            )}

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-outline inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold transition active:scale-[0.99]"
            >
              <MessageCircle className="h-4 w-4 text-primary" aria-hidden />
              Preguntar
            </a>
          </div>
        </Reveal>

        <Reveal variant="fade" className="order-1 lg:order-2">
          <ParallaxMedia
            label="[Placeholder Imagen Texto + Media]"
            hint="1080 × 1350 px · vertical · 4:5"
            src={textMediaImage ?? null}
            strength={24}
            className="aspect-[4/5] w-full rounded-[1.5rem] lg:rounded-[2rem]"
          />
        </Reveal>
      </div>

      {open && product ? (
        <ProductQuickView
          product={product}
          categoryName={categoryName}
          settings={settings}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </section>
  );
}
