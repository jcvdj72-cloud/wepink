"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Product } from "@/lib/products";
import type { StoreSettings } from "@/lib/settings";
import { LandingProductCard } from "./landing-product-card";
import { ParallaxMedia } from "./parallax-media";
import { Reveal } from "./reveal";

type MediaFeatureProps = {
  product: Product | null;
  categoryName?: string | null;
  settings: StoreSettings;
  mediaFeature?: string | null;
};

export function MediaFeature({
  product,
  categoryName,
  settings,
  mediaFeature,
}: MediaFeatureProps) {
  return (
    <section className="relative overflow-hidden section-ambient px-4 py-16 sm:px-8 sm:py-24">
      <div
        aria-hidden
        className="halo-primary pointer-events-none absolute inset-0"
      />

      <div className="relative mx-auto grid w-full max-w-6xl items-center gap-8 lg:grid-cols-[7fr_5fr] lg:gap-12">
        <Reveal variant="fade">
          <ParallaxMedia
            label="[Placeholder Video 4 · Imagen destacada]"
            hint="1200 × 1500 px · vertical · video o foto de ambiente"
            src={mediaFeature ?? null}
            kind="video"
            controls
            strength={30}
            className="aspect-[4/5] w-full rounded-[1.5rem] sm:aspect-[16/11] lg:aspect-[5/6] lg:rounded-[2rem]"
          />
        </Reveal>

        <Reveal variant="rise" delay={120}>
          <p className="eyebrow">En primer plano</p>
          <h2 className="editorial-serif mt-3 text-3xl leading-tight text-foreground sm:text-4xl">
            El favorito de la semana
          </h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
            Un producto que nos encanta y que se agota rápido. Lo reservas hoy y
            lo coordinamos contigo por WhatsApp.
          </p>

          <div className="mt-6">
            {product ? (
              <LandingProductCard
                product={product}
                categoryName={categoryName}
                settings={settings}
                variant="feature"
                priority
              />
            ) : (
              <div className="surface-raised accent-frame rounded-[1.5rem] p-6 text-center">
                <p className="text-sm font-medium text-foreground">
                  Estamos eligiendo el próximo favorito
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-muted">
                  Mientras tanto, mira todo lo que tenemos disponible.
                </p>
                <Link
                  href="/catalogo"
                  className="btn-primary mt-4 inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-semibold"
                >
                  Ver catálogo
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </Link>
              </div>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
