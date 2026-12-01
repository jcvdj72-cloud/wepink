import Link from "next/link";
import {
  BadgeCheck,
  Camera,
  Clock3,
  HeartHandshake,
  MessageCircle,
  QrCode,
  Truck,
} from "lucide-react";
import { formatWhatsapp, generalMessage, whatsappLink } from "@/lib/whatsapp";

type LandingFooterProps = {
  storeName: string;
  tagline: string;
  whatsapp: string;
  instagram: string | null;
};

const GUARANTEES = [
  { icon: QrCode, title: "Pago por QR", detail: "Simple y seguro" },
  { icon: Clock3, title: "Reserva sencilla", detail: "Te guardamos el producto" },
  { icon: HeartHandshake, title: "Atención directa", detail: "Hablas con Maria" },
  { icon: Truck, title: "Entrega coordinada", detail: "Acordamos lugar y hora" },
];

const CURRENT_YEAR = new Date().getFullYear();

function instagramUrl(value: string | null): string | null {
  if (!value) return null;
  const clean = value.trim();
  if (!clean) return null;
  if (/^https?:\/\//i.test(clean)) return clean;
  return `https://instagram.com/${clean.replace(/^@/, "")}`;
}

export function LandingFooter({
  storeName,
  tagline,
  whatsapp,
  instagram,
}: LandingFooterProps) {
  const instagramHref = instagramUrl(instagram);

  return (
    <footer className="footer-surface border-t border-primary/15">
      <div className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
        <nav
          aria-label="Ruta de navegación"
          className="flex flex-wrap items-center gap-1.5 text-[10px] uppercase tracking-[0.18em] text-muted"
        >
          <Link href="/" className="transition hover:text-foreground">
            Inicio
          </Link>
          <span aria-hidden>/</span>
          <Link href="/catalogo" className="transition hover:text-foreground">
            Catálogo
          </Link>
          <span aria-hidden>/</span>
          <Link href="/rifas" className="transition hover:text-foreground">
            Rifas
          </Link>
          <span aria-hidden>/</span>
          <Link href="/legal" className="transition hover:text-foreground">
            Información
          </Link>
        </nav>

        <div className="mt-8 grid gap-8 border-t border-border/70 pt-8">
          <div>
            <p className="eyebrow">{storeName}</p>
            <p className="editorial-serif mt-2 max-w-sm text-2xl leading-tight text-foreground sm:text-3xl">
              {tagline}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <a
                href={whatsappLink(whatsapp, generalMessage(storeName))}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-2 rounded-full border border-border px-4 text-xs font-semibold text-foreground transition hover:border-primary"
              >
                <MessageCircle className="h-4 w-4 text-primary" aria-hidden />
                {formatWhatsapp(whatsapp)}
              </a>

              {instagramHref ? (
                <a
                  href={instagramHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-border px-4 text-xs font-semibold text-foreground transition hover:border-primary"
                >
                  <Camera className="h-4 w-4 text-primary" aria-hidden />
                  Instagram
                </a>
              ) : null}
            </div>
          </div>
        </div>

        <ul className="mt-10 grid grid-cols-2 gap-3 border-t border-border/70 pt-8 lg:grid-cols-4">
          {GUARANTEES.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.title} className="flex items-start gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary ring-1 ring-primary/15">
                  <Icon className="h-4 w-4" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-semibold text-foreground">
                    {item.title}
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-snug text-muted">
                    {item.detail}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>

        <div className="mt-10 flex flex-col gap-4 border-t border-border/70 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-muted">
            <Link href="/legal#privacidad" className="transition hover:text-foreground">
              Privacidad
            </Link>
            <Link href="/legal#terminos" className="transition hover:text-foreground">
              Términos
            </Link>
            <Link href="/legal#cambios" className="transition hover:text-foreground">
              Cambios y devoluciones
            </Link>
          </div>

          <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] text-muted">
            <BadgeCheck className="h-3.5 w-3.5 text-primary" aria-hidden />
            Precios en Bs. · Hora de Bolivia
          </p>
        </div>

        <p className="mt-6 text-[10px] uppercase tracking-[0.28em] text-muted">
          © {CURRENT_YEAR} {storeName} · Hecho con amor en Bolivia
        </p>
      </div>
    </footer>
  );
}
