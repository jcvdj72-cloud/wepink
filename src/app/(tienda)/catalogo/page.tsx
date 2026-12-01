import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, MessageCircle, Search, Sparkles, X } from "lucide-react";
import { ProductCard } from "@/components/store/product-card";
import { createPublicClient } from "@/lib/supabase/public";
import { getStoreSettings } from "@/lib/settings";
import type { Category, Product } from "@/lib/products";
import { generalMessage, whatsappLink } from "@/lib/whatsapp";

export const instant = false;

export const metadata: Metadata = {
  title: "Catálogo",
  description:
    "Productos de belleza, cuidado personal, perfumería y bienestar: cabello, piel y aromas. Reserva fácil por WhatsApp.",
};

function cleanQuery(raw?: string): string {
  return (raw ?? "")
    .replace(/[%_,()*]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
}

function catalogHref(query: string, category?: string): string {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (category) params.set("categoria", category);
  const search = params.toString();
  return search ? `/catalogo?${search}` : "/catalogo";
}

function chipClass(active: boolean): string {
  return [
    "shrink-0 rounded-full border px-3.5 py-2 text-sm font-medium transition",
    active
      ? "border-foreground bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]"
      : "border-border bg-surface text-foreground",
  ].join(" ");
}

export default async function CatalogoPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; categoria?: string }>;
}) {
  const params = await searchParams;
  const query = cleanQuery(params.q);
  const categorySlug = (params.categoria ?? "").trim();
  const settings = await getStoreSettings();

  let categories: Category[] = [];
  let products: Product[] = [];
  let failed = false;

  try {
    const supabase = createPublicClient();

    const categoriesResult = await supabase
      .from("categories")
      .select("*")
      .eq("is_active", true)
      .order("sort_order");

    categories = categoriesResult.data ?? [];

    const selected = categories.find((item) => item.slug === categorySlug);

    let productsQuery = supabase
      .from("products")
      .select("*")
      .eq("is_active", true);

    if (selected) {
      productsQuery = productsQuery.eq("category_id", selected.id);
    }

    if (query) {
      productsQuery = productsQuery.or(
        `name.ilike.%${query}%,description.ilike.%${query}%`,
      );
    }

    const productsResult = await productsQuery
      .order("sort_order")
      .order("name");

    if (productsResult.error) failed = true;
    products = productsResult.data ?? [];
  } catch {
    failed = true;
  }

  const available = products.filter(
    (product) => product.availability !== "made_to_order",
  );
  const madeToOrder = products.filter(
    (product) => product.availability === "made_to_order",
  );
  const categoryNames = new Map(
    categories.map((category) => [category.id, category.name]),
  );
  const activeCategory = categories.find((item) => item.slug === categorySlug);

  const whatsappUrl = whatsappLink(
    settings.whatsapp,
    generalMessage(settings.storeName),
  );

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-4 pt-7">
      <Link
        href="/"
        aria-label="Volver a la página"
        className="mb-4 inline-flex h-11 items-center gap-1.5 rounded-full border border-border bg-surface px-4 text-sm font-semibold text-primary transition active:scale-95"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Volver a la página
      </Link>

      <header>
        <p className="text-[10px] uppercase tracking-[0.24em] text-muted">
          WePink
        </p>
        <h1 className="mt-1 font-display text-3xl text-foreground">
          Catálogo
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">
          Elige lo que te gusta y consúltanos por WhatsApp. También tenemos
          productos por encargo.
        </p>
      </header>

      <div className="mt-5">
        <form action="/catalogo" method="get" className="relative">
          {categorySlug ? (
            <input type="hidden" name="categoria" value={categorySlug} />
          ) : null}

          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden
          />
          <input
            type="search"
            name="q"
            defaultValue={query}
            placeholder="Buscar perfume, sérum, crema…"
            className="field pl-10 pr-10"
            aria-label="Buscar productos"
          />
          {query ? (
            <Link
              href={catalogHref("", categorySlug)}
              aria-label="Limpiar búsqueda"
              className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-border/60 text-muted"
            >
              <X className="h-4 w-4" aria-hidden />
            </Link>
          ) : null}
        </form>

        <div className="mt-3 flex gap-2 overflow-x-auto pb-1.5">
          <Link href={catalogHref(query)} className={chipClass(!activeCategory)}>
            Todas
          </Link>
          {categories.map((category) => (
            <Link
              key={category.id}
              href={catalogHref(query, category.slug)}
              className={chipClass(category.id === activeCategory?.id)}
            >
              {category.name}
            </Link>
          ))}
        </div>
      </div>

      {products.length > 0 ? (
        <p className="mt-4 text-xs text-muted">
          {products.length}{" "}
          {products.length === 1 ? "producto" : "productos"}
          {activeCategory ? ` en ${activeCategory.name}` : ""}
          {query ? ` para “${query}”` : ""}.
        </p>
      ) : null}

      <div className="mt-4 space-y-8">
        {available.length > 0 ? (
          <section>
            <h2 className="font-display text-2xl text-foreground">
              {query || activeCategory ? "Resultados" : "Disponibles"}
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
              {available.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  settings={settings}
                  categoryName={
                    product.category_id
                      ? categoryNames.get(product.category_id)
                      : null
                  }
                  priority={index < 2}
                />
              ))}
            </div>
          </section>
        ) : null}

        {madeToOrder.length > 0 ? (
          <section
            id="por-encargo"
            className="rounded-[1.75rem] border border-primary/20 bg-primary-soft/25 p-4 sm:p-6"
          >
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#D4AF37] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#2b1f26] ring-1 ring-inset ring-[#3B2B33]/15">
                <Sparkles className="h-3 w-3" aria-hidden />
                Por encargo
              </span>
            </div>
            <h2 className="mt-2.5 font-display text-2xl text-foreground">
              Se prepara a pedido
            </h2>
            <p className="mt-1 max-w-lg text-sm leading-relaxed text-muted">
              Estos productos se preparan especialmente para ti. Reserva y
              coordinamos la entrega por WhatsApp.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
              {madeToOrder.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  settings={settings}
                  categoryName={
                    product.category_id
                      ? categoryNames.get(product.category_id)
                      : null
                  }
                />
              ))}
            </div>
          </section>
        ) : null}

        {products.length === 0 ? (
          <section className="rounded-2xl border border-dashed border-border bg-surface/70 px-5 py-12 text-center">
            <p className="font-display text-2xl text-foreground">
              {failed
                ? "No pudimos cargar el catálogo"
                : "No encontramos productos"}
            </p>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted">
              {failed
                ? "Revisa la conexión con la tienda o inténtalo de nuevo en un momento."
                : "Prueba con otra palabra o mira todas las categorías."}
            </p>

            {query || activeCategory ? (
              <Link
                href="/catalogo"
                className="mt-5 inline-flex h-11 items-center justify-center rounded-xl border border-border bg-surface px-5 text-sm font-semibold text-foreground"
              >
                Ver todo el catálogo
              </Link>
            ) : null}

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 flex h-11 items-center justify-center gap-2 rounded-xl bg-[#25D366] px-5 text-sm font-semibold text-white sm:mx-auto sm:w-fit"
            >
              <MessageCircle className="h-4 w-4" aria-hidden />
              Consultar por WhatsApp
            </a>
          </section>
        ) : null}
      </div>
    </main>
  );
}
