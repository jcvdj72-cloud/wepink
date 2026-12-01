import Link from "next/link";
import Image from "next/image";
import { MessageCircle } from "lucide-react";
import { generalMessage, whatsappLink } from "@/lib/whatsapp";

type StoreHeaderProps = {
  storeName: string;
  tagline: string;
  logoUrl: string | null;
  whatsapp: string;
};

export function StoreHeader({
  storeName,
  tagline,
  logoUrl,
  whatsapp,
}: StoreHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-3 px-4">
        <Link href="/" className="flex min-w-0 items-center gap-2.5">
          <span className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-primary/30 bg-primary/10 font-display text-sm text-primary">
            {logoUrl ? (
              <Image
                src={logoUrl}
                alt={storeName}
                fill
                sizes="40px"
                className="object-cover"
              />
            ) : (
              "WP"
            )}
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-sm font-semibold text-foreground">
              {storeName}
            </span>
            <span className="block truncate text-[10px] uppercase tracking-[0.2em] text-muted">
              {tagline}
            </span>
          </span>
        </Link>

        <nav className="flex shrink-0 items-center gap-1">
          <Link
            href="/catalogo"
            className="rounded-full px-3 py-2 text-sm font-medium text-foreground transition hover:bg-primary/10"
          >
            Catálogo
          </Link>
          <Link
            href="/rifas"
            className="rounded-full px-3 py-2 text-sm font-medium text-foreground transition hover:bg-primary/10"
          >
            Rifas
          </Link>
          <a
            href={whatsappLink(whatsapp, generalMessage(storeName))}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Escribir por WhatsApp"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#25D366] text-white shadow-sm transition active:scale-95"
          >
            <MessageCircle className="h-5 w-5" aria-hidden />
          </a>
        </nav>
      </div>
    </header>
  );
}
