import { MessageCircle } from "lucide-react";
import { generalMessage, formatWhatsapp, whatsappLink } from "@/lib/whatsapp";

type StoreFooterProps = {
  storeName: string;
  tagline: string;
  whatsapp: string;
};

export function StoreFooter({ storeName, tagline, whatsapp }: StoreFooterProps) {
  return (
    <footer className="mt-16 border-t border-border bg-surface">
      <div className="mx-auto w-full max-w-5xl px-4 py-9 text-center">
        <p className="font-display text-2xl text-foreground">{storeName}</p>
        <p className="mt-1 text-sm text-muted">{tagline}</p>

        <a
          href={whatsappLink(whatsapp, generalMessage(storeName))}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
        >
          <MessageCircle className="h-4 w-4 text-[#25D366]" aria-hidden />
          {formatWhatsapp(whatsapp)}
        </a>

        <p className="mt-5 text-[10px] uppercase tracking-[0.28em] text-muted">
          Hecho con amor en Bolivia
        </p>
      </div>
    </footer>
  );
}
