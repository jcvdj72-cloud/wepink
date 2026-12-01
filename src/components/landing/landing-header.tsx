"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ChevronRight,
  Menu,
  MessageCircle,
  QrCode,
  Search,
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import { generalMessage, whatsappLink } from "@/lib/whatsapp";

type LandingHeaderProps = {
  storeName: string;
  logoUrl: string | null;
  whatsapp: string;
  tickerText: string;
  tickerEnabled: boolean;
};

const NAV_LINKS = [
  { href: "/catalogo", label: "Catálogo" },
  { href: "/rifas", label: "Rifas" },
];

const HOW_STEPS = [
  {
    icon: ShoppingBag,
    title: "Elige lo que te gusta",
    detail: "Mira el catálogo y toca el producto que quieras.",
  },
  {
    icon: MessageCircle,
    title: "Reserva en un toque",
    detail: "Te guardamos el producto mientras coordinamos.",
  },
  {
    icon: QrCode,
    title: "Paga por QR",
    detail: "Escanea, paga y envía tu comprobante por WhatsApp.",
  },
];

export function LandingHeader({
  storeName,
  logoUrl,
  whatsapp,
  tickerText,
  tickerEnabled,
}: LandingHeaderProps) {
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [atTop, setAtTop] = useState(true);
  const [howOpen, setHowOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  const solid = scrolled || menuOpen || searchOpen;

  useEffect(() => {
    const update = () => {
      setScrolled(window.scrollY > 24);
      setAtTop(window.scrollY === 0);
    };
    const frame = window.requestAnimationFrame(update);
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
    };
  }, []);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      setHowOpen(false);
      setSearchOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const closeAll = () => {
    setMenuOpen(false);
    setSearchOpen(false);
  };

  const onSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const clean = query.trim();
    setSearchOpen(false);
    setMenuOpen(false);
    router.push(clean ? `/catalogo?q=${encodeURIComponent(clean)}` : "/catalogo");
  };

  const ink = solid ? "text-foreground" : "text-white";
  const softInk = solid ? "text-muted" : "text-white/75";

  const tickerMessages = tickerText
    .split("·")
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
  const showTicker = tickerEnabled && tickerMessages.length > 0;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
        solid
          ? "header-solid"
          : "bg-transparent"
      }`}
    >
      {/* Barra de anuncios en movimiento (marquee editorial) */}
      {showTicker ? (
        <div
          aria-hidden={!atTop}
          className={`overflow-hidden border-b border-border/60 bg-surface/85 backdrop-blur-md transition-all duration-300 ease-out ${
            atTop ? "max-h-12 opacity-100" : "max-h-0 opacity-0"
          }`}
        >
          <div className="ticker-track flex w-max items-center py-2">
            {[0, 1].map((copy) => (
              <div
                key={copy}
                className="flex items-center"
                aria-hidden={copy === 1}
              >
                {tickerMessages.map((message) => (
                  <span key={message} className="flex items-center">
                    <span className="px-4 text-[10px] font-medium uppercase tracking-[0.26em] text-foreground/90">
                      {message}
                    </span>
                    <span className="text-[9px] text-primary" aria-hidden>
                      ✦
                    </span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div className="mx-auto grid h-16 w-full max-w-6xl grid-cols-3 items-center gap-2 px-4 sm:h-20 sm:px-8">
        <div aria-hidden />

        <Link
          href="/"
          onClick={closeAll}
          className={`flex min-w-0 items-center justify-center gap-2 ${ink}`}
          aria-label={`${storeName}, ir al inicio`}
        >
          <span
            className={`relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border ${
              solid ? "border-primary/35 bg-primary/10" : "border-white/40 bg-white/15"
            } font-display text-xs`}
          >
            {logoUrl ? (
              <Image
                src={logoUrl}
                alt={storeName}
                fill
                sizes="36px"
                className="object-cover"
              />
            ) : (
              "BH"
            )}
          </span>
          <span className="hidden min-w-0 flex-col leading-none sm:flex">
            <span className="truncate text-[13px] font-medium tracking-[0.18em] uppercase">
              WePink
            </span>
            <span className={`truncate text-[9px] tracking-[0.28em] uppercase ${softInk}`}>
              by Maria
            </span>
          </span>
        </Link>

        <div className="flex items-center justify-end gap-0.5">
          <button
            type="button"
            onClick={() => {
              setSearchOpen((open) => !open);
              setMenuOpen(false);
            }}
            aria-label="Buscar productos"
            aria-expanded={searchOpen}
            className={`flex h-9 w-9 items-center justify-center rounded-full transition hover:bg-white/10 ${ink}`}
          >
            {searchOpen ? (
              <X className="h-[18px] w-[18px]" aria-hidden />
            ) : (
              <Search className="h-[18px] w-[18px]" aria-hidden />
            )}
          </button>

          <Link
            href="/admin"
            aria-label="Entrar a mi tienda"
            className={`hidden h-9 w-9 items-center justify-center rounded-full transition hover:bg-white/10 sm:flex ${ink}`}
          >
            <User className="h-[18px] w-[18px]" aria-hidden />
          </Link>

          <Link
            href="/catalogo"
            aria-label="Ver catálogo"
            className={`hidden h-9 w-9 items-center justify-center rounded-full transition hover:bg-white/10 sm:flex ${ink}`}
          >
            <ShoppingBag className="h-[18px] w-[18px]" aria-hidden />
          </Link>

          <button
            type="button"
            onClick={() => {
              setMenuOpen((open) => !open);
              setSearchOpen(false);
            }}
            aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={menuOpen}
            className={`flex h-9 w-9 items-center justify-center rounded-full transition hover:bg-white/10 ${ink}`}
          >
            {menuOpen ? (
              <X className="h-[18px] w-[18px]" aria-hidden />
            ) : (
              <Menu className="h-[18px] w-[18px]" aria-hidden />
            )}
          </button>
        </div>
      </div>

      {searchOpen ? (
        <div className="border-t border-border/70 bg-surface/95 px-4 py-3 backdrop-blur-xl">
          <form
            onSubmit={onSearch}
            className="mx-auto flex w-full max-w-3xl items-center gap-2"
          >
            <input
              ref={searchRef}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              type="search"
              placeholder="Buscar shampoo, labial, sérum…"
              aria-label="Buscar productos"
              className="field"
            />
            <button
              type="submit"
              className="btn-primary inline-flex h-12 shrink-0 items-center gap-1.5 rounded-xl px-4 text-sm font-semibold"
            >
              Buscar
              <ArrowRight className="h-4 w-4" aria-hidden />
            </button>
          </form>
        </div>
      ) : null}

      {menuOpen ? (
        <div className="border-t border-border bg-surface/97 px-4 pb-5 pt-3 backdrop-blur-xl sm:px-8">
          <nav className="mx-auto w-full max-w-3xl">
            <ul className="divide-y divide-border/70">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={closeAll}
                    className="flex items-center justify-between py-3 text-sm font-medium text-foreground"
                  >
                    {link.label}
                    <ChevronRight className="h-4 w-4 text-muted" aria-hidden />
                  </Link>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setHowOpen(true);
                  }}
                  className="flex w-full items-center justify-between py-3 text-left text-sm font-medium text-foreground"
                >
                  Cómo comprar
                  <ChevronRight className="h-4 w-4 text-muted" aria-hidden />
                </button>
              </li>
              <li>
                <Link
                  href="/admin"
                  onClick={closeAll}
                  className="flex items-center justify-between py-3 text-sm font-medium text-foreground"
                >
                  Mi tienda
                  <ChevronRight className="h-4 w-4 text-muted" aria-hidden />
                </Link>
              </li>
            </ul>

            <a
              href={whatsappLink(whatsapp, generalMessage(storeName))}
              target="_blank"
              rel="noopener noreferrer"
              onClick={closeAll}
              className="btn-primary mt-4 flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold"
            >
              <MessageCircle className="h-4 w-4" aria-hidden />
              Escribir por WhatsApp
            </a>
          </nav>
        </div>
      ) : null}

      {howOpen ? (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-foreground/45 p-0 backdrop-blur-sm sm:items-center sm:p-6"
          onClick={(event) => {
            if (event.target === event.currentTarget) setHowOpen(false);
          }}
        >
          <div className="animate-float-in w-full max-w-md rounded-t-[1.75rem] border border-border bg-surface p-5 sm:rounded-[1.75rem]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] uppercase tracking-[0.26em] text-muted">
                  Sin complicaciones
                </p>
                <h2 className="mt-1 font-display text-2xl text-foreground">
                  Cómo comprar
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setHowOpen(false)}
                aria-label="Cerrar"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-muted"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>

            <ol className="mt-4 space-y-3">
              {HOW_STEPS.map((step, index) => {
                const StepIcon = step.icon;
                return (
                  <li
                    key={step.title}
                    className="flex items-start gap-3 rounded-xl border border-border/80 bg-background/60 p-3"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                      {index + 1}
                    </span>
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                        <StepIcon className="h-3.5 w-3.5 text-primary" aria-hidden />
                        {step.title}
                      </span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-muted">
                        {step.detail}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ol>

            <a
              href={whatsappLink(whatsapp, generalMessage(storeName))}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary mt-4 flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold"
            >
              <MessageCircle className="h-4 w-4" aria-hidden />
              Tengo una duda
            </a>
          </div>
        </div>
      ) : null}
    </header>
  );
}
