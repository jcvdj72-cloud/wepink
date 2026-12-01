"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { ProductQuickView } from "@/components/store/product-quick-view";
import type { WarpCard } from "@/components/ui/warp-carousel";
import { formatBs } from "@/lib/format";
import {
  isSoldOut,
  productBadge,
  type Category,
  type Product,
} from "@/lib/products";
import type { StoreSettings } from "@/lib/settings";
import { Reveal } from "./reveal";

const WarpCarousel = dynamic(
  () => import("@/components/ui/warp-carousel").then((mod) => mod.WarpCarousel),
  { ssr: false },
);

// Escritorio (>=1024px) conserva el autoplay; móvil y tablet (<1024px) van
// abiertos, altos y con refracción lateral, sin autoplay.
const WIDE_QUERY = "(min-width: 1024px)";
const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeMedia(query: string, onChange: () => void) {
  const mq = window.matchMedia(query);
  mq.addEventListener?.("change", onChange);
  return () => mq.removeEventListener?.("change", onChange);
}

function subscribeWide(onChange: () => void) {
  return subscribeMedia(WIDE_QUERY, onChange);
}

function subscribeReduced(onChange: () => void) {
  return subscribeMedia(REDUCED_QUERY, onChange);
}

function useWideScreen() {
  return useSyncExternalStore(
    subscribeWide,
    () => window.matchMedia(WIDE_QUERY).matches,
    () => false,
  );
}

function useReducedMotion() {
  return useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(REDUCED_QUERY).matches,
    () => false,
  );
}

/* ------------------------------------------------------------------ */
/* Card copy and colours                                               */
/* ------------------------------------------------------------------ */

/** Two lines that fit the 256 unit card width; the rest is ellipsized. */
function wrapTwoLines(text: string, max = 30): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;

  const words = clean.split(" ");
  const first: string[] = [];
  let rest = words;

  while (rest.length && [...first, rest[0]].join(" ").length <= max) {
    first.push(rest[0]);
    rest = rest.slice(1);
  }

  const line1 = first.join(" ") || words[0].slice(0, max);
  const tail = (first.length ? rest : words.slice(1)).join(" ");
  const line2 =
    tail.length > max ? `${tail.slice(0, max - 1).trimEnd()}…` : tail;

  return line2 ? `${line1}\n${line2}` : line1;
}

/** Price for the card numeral: no decimals when they are zero. */
function cardPrice(price: number): string {
  const value = Number.isFinite(price) ? price : 0;
  const hasCents = Math.round(value * 100) % 100 !== 0;

  return new Intl.NumberFormat("es-BO", {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0,
  }).format(value);
}

function hexToRgb(hex: string): [number, number, number] {
  let value = hex.trim().replace("#", "");
  if (value.length === 3 || value.length === 4) {
    value = value
      .split("")
      .map((char) => char + char)
      .join("");
  }
  const parsed = Number.parseInt(value.slice(0, 6), 16);
  if (Number.isNaN(parsed)) return [0, 0, 0];
  return [(parsed >> 16) & 255, (parsed >> 8) & 255, parsed & 255];
}

function toHex(rgb: [number, number, number]): string {
  return `#${rgb
    .map((channel) =>
      Math.max(0, Math.min(255, Math.round(channel)))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

function mixHex(from: string, to: string, amount: number): string {
  const a = hexToRgb(from);
  const b = hexToRgb(to);
  const t = Math.max(0, Math.min(1, amount));
  return toHex([
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ]);
}

/**
 * 42 colour mesh for the cards without a photo, built only from the active
 * theme: deep espresso at the bottom so white copy and gold numerals keep
 * their contrast, champagne and rose towards the top.
 */
function buildMesh(theme: StoreSettings["theme"], seed: number): string[] {
  // deep tone of the active primary: plum for pink, forest for green, taupe for stone
  const deep = mixHex(theme.primary, "#160d11", 0.8);
  const palette = [deep, theme.primary, theme.rose, theme.primarySoft];
  const anchors = palette.map(
    (_, index) => palette[(index + seed) % palette.length],
  );

  // 6 by 7 grid, read row by row from the top left
  const colors: string[] = [];
  for (let row = 0; row < 7; row += 1) {
    for (let column = 0; column < 6; column += 1) {
      const u = column / 5;
      const v = row / 6;
      const top = mixHex(anchors[0], anchors[1], u);
      const bottom = mixHex(anchors[2], anchors[3], u);
      const blended = mixHex(top, bottom, v);
      colors.push(mixHex(blended, deep, 0.16 + v * 0.36));
    }
  }

  return colors;
}

/* ------------------------------------------------------------------ */
/* Section                                                             */
/* ------------------------------------------------------------------ */

type WarpShowcaseProps = {
  products: Product[];
  categories: Category[];
  settings: StoreSettings;
  /** Ancla del bloque; cada instancia usa la suya para no colisionar. */
  id?: string;
  /** Texto pequeño sobre el título. */
  eyebrow?: string;
  /** Título editorial del bloque. */
  title?: string;
};

export function WarpShowcase({
  products,
  categories,
  settings,
  id = "nuevo",
  eyebrow = "Recién llegado",
  title = "Nuevo en la boutique",
}: WarpShowcaseProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);

  const wide = useWideScreen();
  const reduced = useReducedMotion();

  useEffect(() => {
    const node = frameRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setReady(true);
          observer.disconnect();
        }
      },
      { rootMargin: "600px 0px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const categoryNames = useMemo(
    () => new Map(categories.map((category) => [category.id, category.name])),
    [categories],
  );

  const { theme } = settings;

  const cards = useMemo<WarpCard[]>(
    () =>
      products.map((product, index) => {
        const category = product.category_id
          ? categoryNames.get(product.category_id)
          : null;
        const badge = productBadge(product);

        return {
          title: wrapTwoLines(product.name),
          value: cardPrice(product.price),
          unit: "Bs.",
          footer: badge ?? category ?? "WePink",
          image: product.images?.[0] || undefined,
          mesh: buildMesh(theme, index),
          numeral: ["#FFF6E3", "#EFC77E"],
          accent: "#F0D6A6",
          glow: mixHex(index % 2 === 0 ? theme.primarySoft : theme.rose, "#ffffff", 0.55),
          detail: "none",
        };
      }),
    [products, categoryNames, theme],
  );

  if (!products.length) {
    return (
      <section id={id} className="px-4 py-16 sm:px-8 sm:py-24">
        <div className="mx-auto w-full max-w-6xl">
          <Reveal variant="rise">
            <p className="eyebrow">{eyebrow}</p>
            <h2 className="editorial-serif mt-2 text-3xl text-foreground sm:text-4xl">
              {title}
            </h2>
          </Reveal>

          <div className="surface-raised accent-frame mt-8 rounded-[1.5rem] p-8 text-center">
            <p className="text-sm font-medium text-foreground">
              Estamos preparando lo nuevo
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">
              Mientras tanto, descubre todo lo que tenemos disponible.
            </p>
            <Link
              href="/catalogo"
              className="btn-primary mt-4 inline-flex h-11 items-center gap-1.5 rounded-full px-5 text-xs font-semibold"
            >
              Ver catálogo
              <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const index = Math.min(active, products.length - 1);
  const product = products[index];
  const categoryName = product.category_id
    ? categoryNames.get(product.category_id)
    : null;
  const badge = productBadge(product);
  const soldOut = isSoldOut(product);

  return (
    <section id={id} className="px-4 pb-16 pt-10 sm:px-8 sm:pt-12 lg:py-24">
      <div className="mx-auto w-full max-w-6xl">
        <Reveal variant="rise">
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
            <div>
              <p className="eyebrow">{eyebrow}</p>
              <h2 className="editorial-serif mt-2 text-3xl text-foreground sm:text-4xl">
                {title}
              </h2>
            </div>

            <Link
              href="/catalogo"
              className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary underline decoration-primary/60 decoration-1 underline-offset-4 transition hover:decoration-primary sm:pb-1"
            >
              Ver todo el catálogo
              <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </div>
        </Reveal>

        <Reveal variant="fade" delay={90}>
          <div ref={frameRef} className="warp-frame">
            {ready ? (
              <WarpCarousel
                cards={cards}
                index={index}
                onIndexChange={setActive}
                onFrontCardClick={() => setOpen(true)}
                autoplay={wide && !reduced}
                interval={6}
                step={1}
                // vista abierta en todos los tamaños: el anillo crece, la refracción lateral es
                // ancha y el escenario es transparente para fundirse con el fondo del tema
                zoom={wide ? 1.3 : 1.5}
                warp={1}
                lens={176}
                transparent
                background={theme.background}
                fontVar="--font-editorial"
                ariaLabel={`${title}: productos`}
                className="warp-stage"
                style={{
                  minHeight: 0,
                  height: "100%",
                  aspectRatio: "auto",
                }}
              />
            ) : (
              <div className="warp-skeleton" aria-hidden />
            )}

            <noscript>
              <ul className="warp-noscript">
                {products.map((item) => (
                  <li key={item.id}>
                    <Link href="/catalogo">{item.name}</Link>
                    <span> · {formatBs(item.price)}</span>
                  </li>
                ))}
              </ul>
            </noscript>
          </div>
        </Reveal>

        <div className="warp-panel">
          <div className="warp-info" aria-live="polite">
            <p className="eyebrow">
              {categoryName ?? "WePink"}
              {badge ? <span className="warp-badge">{badge}</span> : null}
            </p>
            <h3 className="warp-name">{product.name}</h3>
            <p className="warp-price">{formatBs(product.price)}</p>
          </div>

          <div className="warp-actions">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="btn-primary warp-cta"
            >
              {soldOut ? "Ver producto" : "Ver y reservar"}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </button>

            <div
              className="warp-dots"
              role="group"
              aria-label="Elegir producto"
            >
              {products.map((item, dotIndex) => (
                <button
                  key={item.id}
                  type="button"
                  className="warp-dot"
                  data-active={dotIndex === index ? "true" : undefined}
                  aria-pressed={dotIndex === index}
                  aria-label={`Ver ${item.name}`}
                  onClick={() => setActive(dotIndex)}
                />
              ))}
            </div>
          </div>
        </div>

        <p className="warp-hint">
          Desliza o toca las tarjetas para ver más
          <span aria-hidden>
            {" "}
            · {index + 1} / {products.length}
          </span>
        </p>
      </div>

      {open ? (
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
