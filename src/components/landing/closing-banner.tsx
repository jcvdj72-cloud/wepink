"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ParallaxMedia } from "./parallax-media";
import { Reveal } from "./reveal";

type ClosingBannerProps = {
  closingBanner?: string | null;
};

export function ClosingBanner({ closingBanner }: ClosingBannerProps) {
  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0">
        <ParallaxMedia
          label="[Placeholder Banner Final]"
          hint="1920 × 900 px · horizontal · banner de cierre"
          src={closingBanner ?? null}
          strength={34}
          className="h-full w-full"
        />
      </div>

      <div aria-hidden className="closing-veil absolute inset-0" />

      <div className="relative z-10 mx-auto flex min-h-[62svh] w-full max-w-3xl flex-col items-center justify-center px-5 py-20 text-center">
        <Reveal variant="rise">
          <p className="text-[10px] font-medium uppercase tracking-[0.34em] text-white/75">
            WePink
          </p>
          <h2 className="editorial-serif mt-4 text-[2.2rem] leading-[1.1] text-white sm:text-5xl">
            Tu próximo favorito
            <br />
            ya está aquí
          </h2>
          <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-white/80">
            Reserva fácil, paga por QR y recibe tu pedido coordinado por
            WhatsApp.
          </p>
          <Link
            href="/catalogo"
            className="mt-7 inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white px-7 text-sm font-semibold text-foreground transition hover:bg-white/90 active:scale-[0.99]"
          >
            Explorar catálogo
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </Reveal>
      </div>
    </section>
  );
}
