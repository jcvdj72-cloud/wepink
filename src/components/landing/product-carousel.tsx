"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Category, Product } from "@/lib/products";
import type { StoreSettings } from "@/lib/settings";
import { LandingProductCard } from "./landing-product-card";
import { Reveal } from "./reveal";

type ProductCarouselProps = {
  id: string;
  eyebrow?: string;
  title: string;
  categories: Category[];
  products: Product[];
  settings: StoreSettings;
  showTabs?: boolean;
};

const ALL = "all";

function EmptyCard() {
  return (
    <div className="flex h-full w-[74%] shrink-0 flex-col rounded-[1.25rem] border border-border/60 bg-surface/60 p-3 sm:w-[46%] lg:w-[calc(25%-0.75rem)]">
      <div className="media-placeholder relative aspect-[200/240] w-full overflow-hidden rounded-lg">
        <span className="relative z-10 flex h-full w-full items-center justify-center px-4 text-center text-[9px] uppercase tracking-[0.16em] text-foreground/70">
          [Placeholder Producto]
        </span>
      </div>
      <p className="mt-4 text-[9px] uppercase tracking-[0.24em] text-muted">
        WePink
      </p>
      <p className="product-title mt-1 text-sm font-medium text-foreground">
        Producto de la boutique
      </p>
      <div className="mt-auto flex items-end justify-between gap-3 pt-4">
        <span className="text-sm font-semibold text-foreground">Bs. 0,00</span>
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
          Próximamente
        </span>
      </div>
    </div>
  );
}

export function ProductCarousel({
  id,
  eyebrow,
  title,
  categories,
  products,
  settings,
  showTabs = true,
}: ProductCarouselProps) {
  const [active, setActive] = useState(ALL);
  const trackRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const tabs = categories.filter((category) =>
    products.some((product) => product.category_id === category.id),
  );

  const filtered =
    active === ALL
      ? products
      : products.filter((product) => product.category_id === active);

  const categoryNames = new Map(
    categories.map((category) => [category.id, category.name]),
  );

  useEffect(() => {
    const button = tabRefs.current[active];
    const indicator = indicatorRef.current;
    if (!button || !indicator) return;

    const update = () => {
      indicator.style.width = `${button.offsetWidth}px`;
      indicator.style.transform = `translate3d(${button.offsetLeft}px,0,0)`;
    };

    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [active]);

  useEffect(() => {
    const track = trackRef.current;
    if (track) track.scrollTo({ left: 0, behavior: "smooth" });
    if (barRef.current) barRef.current.style.transform = "scaleX(0.08)";
  }, [active]);

  const updateProgress = useCallback(() => {
    const track = trackRef.current;
    const bar = barRef.current;
    if (!track || !bar) return;

    const max = track.scrollWidth - track.clientWidth;
    const ratio = max > 0 ? track.scrollLeft / max : 0;
    bar.style.transform = `scaleX(${Math.min(Math.max(ratio, 0.08), 1).toFixed(4)})`;
  }, []);

  const scrollByCard = (direction: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    const card = track.querySelector<HTMLElement>("[data-card]");
    const step = card ? card.offsetWidth + 16 : track.clientWidth * 0.8;
    track.scrollBy({ left: direction * step, behavior: "smooth" });
  };

  return (
    <section id={id} className="section-ambient px-4 py-16 sm:px-8 sm:py-24">
      <div className="mx-auto w-full max-w-6xl">
        <Reveal variant="rise">
          <div className="flex items-end justify-between gap-4">
            <div>
              {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
              <h2 className="editorial-serif mt-2 text-3xl text-foreground sm:text-4xl">
                {title}
              </h2>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => scrollByCard(-1)}
                aria-label="Ver productos anteriores"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-primary/30 text-primary transition hover:border-primary hover:text-primary active:scale-95"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => scrollByCard(1)}
                aria-label="Ver más productos"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-primary/30 text-primary transition hover:border-primary hover:text-primary active:scale-95"
              >
                <ArrowRight className="h-4 w-4" aria-hidden />
              </button>
            </div>
          </div>
        </Reveal>

        {showTabs && tabs.length > 0 ? (
          <div className="mt-7 overflow-x-auto hide-scrollbar">
            <div className="relative mx-auto flex w-max items-center gap-1 rounded-full border border-border/70 bg-surface/60 px-1.5 backdrop-blur-sm">
              <button
                type="button"
                ref={(node) => {
                  tabRefs.current[ALL] = node;
                }}
                onClick={() => setActive(ALL)}
                aria-pressed={active === ALL}
                className={`relative z-10 whitespace-nowrap px-3.5 py-2.5 text-[10px] font-medium uppercase tracking-[0.2em] transition sm:px-4 ${
                  active === ALL ? "text-foreground" : "text-muted hover:text-foreground"
                }`}
              >
                Todo
              </button>

              {tabs.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  ref={(node) => {
                    tabRefs.current[category.id] = node;
                  }}
                  onClick={() => setActive(category.id)}
                  aria-pressed={active === category.id}
                  className={`relative z-10 whitespace-nowrap px-3.5 py-2.5 text-[10px] font-medium uppercase tracking-[0.2em] transition sm:px-4 ${
                    active === category.id
                      ? "text-foreground"
                      : "text-muted hover:text-foreground"
                  }`}
                >
                  {category.name}
                </button>
              ))}

              <span
                ref={indicatorRef}
                aria-hidden
                className="absolute bottom-0 left-0 h-px bg-primary transition-[width,transform] duration-500 ease-out"
                style={{ width: 0 }}
              />
            </div>
          </div>
        ) : null}

        <div
          ref={trackRef}
          onScroll={updateProgress}
          className="hide-scrollbar mt-7 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-1"
        >
          {filtered.length > 0 ? (
            filtered.map((product, index) => (
              <div
                key={product.id}
                data-card
                className="w-[74%] shrink-0 snap-start sm:w-[46%] lg:w-[calc(25%-0.75rem)]"
              >
                <LandingProductCard
                  product={product}
                  settings={settings}
                  categoryName={
                    product.category_id
                      ? categoryNames.get(product.category_id)
                      : null
                  }
                  priority={index < 2}
                />
              </div>
            ))
          ) : (
            <>
              <EmptyCard />
              <EmptyCard />
              <EmptyCard />
              <EmptyCard />
            </>
          )}
        </div>

        <div className="mt-5 h-px w-full rounded-full bg-border/70">
          <span
            ref={barRef}
            aria-hidden
            className="block h-px origin-left rounded-full bg-primary shadow-[0_0_8px_-1px_var(--primary)]"
            style={{ transform: "scaleX(0.08)" }}
          />
        </div>
      </div>
    </section>
  );
}
