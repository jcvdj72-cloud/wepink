"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  Maximize,
  MessageCircle,
  Minimize,
  Pause,
  Play,
} from "lucide-react";
import { formatBs } from "@/lib/format";
import { isSoldOut, productBadge, type Product } from "@/lib/products";
import type { StoreSettings } from "@/lib/settings";
import { readableText } from "@/lib/color";
import { generalMessage, whatsappLink } from "@/lib/whatsapp";
import { LiveQrCard } from "./live-qr-card";

const SLIDE_MS = 5000;

type Framing = "portrait" | "landscape";

export function LiveShowcase({
  products,
  settings,
  qrDataUrl,
  catalogUrl,
}: {
  products: Product[];
  settings: StoreSettings;
  qrDataUrl: string | null;
  catalogUrl: string;
}) {
  const slides = useMemo(
    () => products.filter((product) => Boolean(product.images?.[0])),
    [products],
  );

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [framing, setFraming] = useState<Framing>("landscape");
  const [accent, setAccent] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const total = slides.length;
  const active = total > 0 ? slides[index % total] : undefined;
  const activeId = active?.id;
  const activeImage = active?.images?.[0] ?? null;

  const go = useCallback(
    (direction: 1 | -1) => {
      setIndex((current) => (total ? (current + direction + total) % total : 0));
    },
    [total],
  );

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (paused || reduced || total <= 1) return;
    const timer = setTimeout(() => {
      setIndex((current) => (current + 1) % total);
    }, SLIDE_MS);
    return () => clearTimeout(timer);
  }, [paused, reduced, total, index]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) setPaused(true);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") go(1);
      if (event.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  useEffect(() => {
    if (!activeId || !activeImage) return;
    let cancelled = false;
    const image = new window.Image();
    image.crossOrigin = "anonymous";
    image.onload = () => {
      if (cancelled) return;
      setFraming(
        image.naturalHeight > image.naturalWidth ? "portrait" : "landscape",
      );
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 1;
        canvas.height = 1;
        const context = canvas.getContext("2d");
        if (!context) return;
        context.drawImage(image, 0, 0, 1, 1);
        const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
        setAccent(
          `#${[r, g, b]
            .map((value) => value.toString(16).padStart(2, "0"))
            .join("")}`,
        );
      } catch {
        setAccent(null);
      }
    };
    image.src = activeImage;
    return () => {
      cancelled = true;
    };
  }, [activeId, activeImage]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await containerRef.current?.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Pantalla completa no disponible: se ignora sin interrumpir.
    }
  };

  const brand = settings.storeName;
  const tagline = settings.tagline;
  const whatsappUrl = whatsappLink(settings.whatsapp, generalMessage(brand));
  const accentColor = accent ?? settings.theme.primary;
  const onAccent = readableText(accentColor);

  if (total === 0) {
    return (
      <div
        ref={containerRef}
        className="relative flex h-dvh w-full flex-col items-center justify-center overflow-hidden px-6 text-center"
        style={{
          background: `radial-gradient(circle at 30% 18%, ${settings.theme.rose}, transparent 55%), linear-gradient(160deg, ${settings.theme.background}, ${settings.theme.primarySoft})`,
        }}
      >
        <p className="text-[10px] font-semibold uppercase tracking-[0.34em] text-foreground/60">
          {brand}
        </p>
        <h1 className="mt-2 font-display text-3xl text-foreground">
          Estamos preparando el catálogo
        </h1>
        <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">
          Mientras tanto, escríbenos y con gusto te contamos qué tenemos
          disponible.
        </p>
        <div className="mt-6 flex flex-col items-center gap-4">
          <LiveQrCard
            qrDataUrl={qrDataUrl}
            catalogUrl={catalogUrl}
            accent={accentColor}
          />
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#25D366] px-5 text-sm font-semibold text-white"
          >
            <MessageCircle className="h-4 w-4" aria-hidden />
            Escribir por WhatsApp
          </a>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative h-dvh w-full overflow-hidden bg-foreground"
      aria-roledescription="exhibición de productos"
    >
      {slides.map((product, position) => {
        const image = product.images[0];
        const isActive = position === index % total;
        return (
          <div
            key={product.id}
            aria-hidden={!isActive}
            className={`absolute inset-0 transition-opacity duration-700 ease-out ${
              isActive ? "opacity-100" : "pointer-events-none opacity-0"
            }`}
          >
            <div className="absolute inset-0 scale-110 blur-2xl">
              <Image
                src={image}
                alt=""
                fill
                sizes="100vw"
                className="object-cover opacity-70"
              />
            </div>
            <div
              className={`absolute inset-0 ${
                isActive && !reduced ? "animate-ken-burns" : ""
              }`}
            >
              <Image
                src={image}
                alt={product.name}
                fill
                sizes="100vw"
                priority={position === 0}
                className="object-contain"
                style={{
                  objectPosition:
                    framing === "portrait" ? "center 32%" : "center",
                  padding: "clamp(0.5rem, 3vw, 2.5rem)",
                }}
              />
            </div>
          </div>
        );
      })}

      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background: `linear-gradient(180deg, color-mix(in srgb, ${accentColor} 22%, transparent) 0%, transparent 22%, transparent 55%, color-mix(in srgb, ${accentColor} 30%, transparent) 100%)`,
        }}
      />

      {paused || reduced || total <= 1 ? null : (
        <div
          key={index}
          aria-hidden
          className="animate-live-progress absolute inset-x-0 top-0 z-20 h-[3px] origin-left"
          style={{ backgroundColor: accentColor }}
        />
      )}

      <header className="absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-3 p-4 pt-5">
        <div
          className="min-w-0 rounded-2xl px-3 py-2 backdrop-blur-md"
          style={{
            backgroundColor: `color-mix(in srgb, ${accentColor} 26%, transparent)`,
          }}
        >
          <p
            className="truncate font-display text-lg leading-tight sm:text-xl"
            style={{ color: onAccent }}
          >
            {brand}
          </p>
          <p
            className="truncate text-[10px] uppercase tracking-[0.22em]"
            style={{ color: onAccent, opacity: 0.82 }}
          >
            {tagline}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setPaused((value) => !value)}
            aria-label={paused ? "Reanudar" : "Pausar"}
            className="glass flex h-10 w-10 items-center justify-center rounded-full text-foreground transition active:scale-95"
          >
            {paused ? (
              <Play className="h-4 w-4" aria-hidden />
            ) : (
              <Pause className="h-4 w-4" aria-hidden />
            )}
          </button>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Escribir por WhatsApp"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#25D366] text-white shadow-sm transition active:scale-95"
          >
            <MessageCircle className="h-5 w-5" aria-hidden />
          </a>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? "Salir de pantalla completa" : "Pantalla completa"}
            className="glass flex h-10 w-10 items-center justify-center rounded-full text-foreground transition active:scale-95"
          >
            {isFullscreen ? (
              <Minimize className="h-4 w-4" aria-hidden />
            ) : (
              <Maximize className="h-4 w-4" aria-hidden />
            )}
          </button>
        </div>
      </header>

      <footer className="absolute inset-x-0 bottom-0 z-20 p-4 pb-5">
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              {active ? (
                <span
                  className="rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em]"
                  style={{ backgroundColor: accentColor, color: onAccent }}
                >
                  {productBadge(active) ??
                    (isSoldOut(active) ? "Agotado" : "Disponible")}
                </span>
              ) : null}
              {active ? (
                <span
                  className="rounded-full px-2.5 py-1 text-[10px] font-semibold backdrop-blur-md"
                  style={{
                    backgroundColor: `color-mix(in srgb, ${accentColor} 24%, transparent)`,
                    color: onAccent,
                  }}
                >
                  {formatBs(active.price)}
                </span>
              ) : null}
            </div>
            <h2
              className="mt-2 line-clamp-2 font-display leading-tight text-white drop-shadow"
              style={{ fontSize: "clamp(1.5rem, 6vw, 2.75rem)" }}
            >
              {active?.name}
            </h2>
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              {slides.map((product, position) => (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => setIndex(position)}
                  aria-label={`Ver ${product.name}`}
                  aria-current={position === index % total}
                  className="h-1.5 rounded-full transition-all"
                  style={{
                    width:
                      position === index % total ? "1.5rem" : "0.4rem",
                    backgroundColor:
                      position === index % total
                        ? accentColor
                        : "rgba(255,255,255,0.55)",
                  }}
                />
              ))}
            </div>
          </div>

          <div className="shrink-0">
            <LiveQrCard
              qrDataUrl={qrDataUrl}
              catalogUrl={catalogUrl}
              accent={accentColor}
            />
          </div>
        </div>
      </footer>
    </div>
  );
}