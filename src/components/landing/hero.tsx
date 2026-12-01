"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, MessageCircle, Ticket } from "lucide-react";
import { PlaceholderMedia } from "./placeholder-media";

type HeroProps = {
  storeName: string;
  tagline: string;
  whatsappUrl: string;
  heroImage?: string | null;
};

const WORDS = ["merece", "necesita", "celebra", "agradece"];

export function Hero({ storeName, tagline, whatsappUrl, heroImage }: HeroProps) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % WORDS.length);
    }, 2800);

    return () => window.clearInterval(timer);
  }, []);

  return (
    <section className="relative flex h-[100svh] min-h-[620px] w-full items-center overflow-hidden sm:items-center">
      <div className="absolute inset-0">
        <PlaceholderMedia
          label="[Placeholder Imagen Hero]"
          hint="1920 × 1080 px · horizontal · foto de producto o ambiente"
          src={heroImage ?? null}
          sizes="100vw"
          priority
          className="h-full w-full"
        />
      </div>

      <div
        aria-hidden
        className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.38)_0%,rgba(0,0,0,0.12)_30%,rgba(0,0,0,0.42)_62%,rgba(0,0,0,0.78)_100%)]"
      />

      <div className="relative z-10 mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 sm:py-0">
        <div className="max-w-xl text-white">
          <p
            className="hero-line text-[12px] font-semibold uppercase tracking-[0.34em] text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)]"
            style={{ animationDelay: "60ms" }}
          >
            {storeName} · Guayaramerín, Bolivia
          </p>

          <h1 className="editorial-serif mt-5 text-[3.15rem] font-medium leading-[1.04] drop-shadow-[0_3px_14px_rgba(0,0,0,0.5)] sm:text-6xl">
            <span
              className="hero-line block"
              style={{ animationDelay: "160ms" }}
            >
              El cuidado
            </span>
            <span
              className="hero-line block"
              style={{ animationDelay: "260ms" }}
            >
              que tu cabello
            </span>
            <span
              className="hero-line relative mt-1 block h-[1.18em] overflow-hidden"
              style={{ animationDelay: "360ms" }}
            >
              <span className="sr-only">{WORDS[0]}</span>
              {WORDS.map((word, wordIndex) => (
                <span
                  key={word}
                  aria-hidden
                  className={`absolute inset-x-0 top-0 italic font-semibold transition duration-700 ease-out drop-shadow-[0_2px_10px_rgba(0,0,0,0.5)] ${
                    wordIndex === index
                      ? "translate-y-0 opacity-100"
                      : "translate-y-4 opacity-0"
                  }`}
                >
                  {word}
                </span>
              ))}
            </span>
          </h1>

          <p
            className="hero-line mt-6 max-w-md text-[15px] leading-relaxed text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)] sm:text-base"
            style={{ animationDelay: "460ms" }}
          >
            {tagline}. Reserva fácil, paga por QR y recibe atención directa.
          </p>

          <div
            className="hero-line mt-7 flex flex-col gap-2.5 sm:flex-row"
            style={{ animationDelay: "560ms" }}
          >
            <Link
              href="/catalogo"
              className="btn-primary inline-flex h-16 w-full items-center justify-center gap-2.5 rounded-full px-8 text-base font-semibold transition hover:opacity-95 active:scale-[0.99] sm:w-auto"
            >
              Ver catálogo
              <ArrowRight className="h-5 w-5" aria-hidden />
            </Link>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-16 w-full items-center justify-center gap-2.5 rounded-full border border-white/45 px-8 text-base font-semibold text-white backdrop-blur-sm transition hover:bg-white/10 active:scale-[0.99] sm:w-auto"
            >
              <MessageCircle className="h-5 w-5" aria-hidden />
              Escríbenos
            </a>
          </div>

          <Link
            href="/rifas"
            className="hero-line mt-2.5 inline-flex h-16 w-full items-center justify-center gap-2.5 rounded-full bg-[linear-gradient(135deg,#7a1f3d_0%,#a83250_58%,#d4af37_150%)] px-8 text-base font-semibold text-white shadow-[0_18px_38px_-16px_rgba(122,31,61,0.75),inset_0_1px_0_rgba(255,255,255,0.35)] ring-1 ring-[#d4af37]/60 transition hover:brightness-105 active:scale-[0.99] sm:w-auto"
            style={{ animationDelay: "620ms" }}
          >
            <Ticket className="h-5 w-5" aria-hidden />
            Rifa
          </Link>
        </div>
      </div>

      <div
        aria-hidden
        className="absolute bottom-6 right-6 hidden items-center gap-2 text-[9px] uppercase tracking-[0.3em] text-white/70 sm:flex"
      >
        Desliza
        <span className="block h-8 w-px bg-white/40" />
      </div>
    </section>
  );
}
