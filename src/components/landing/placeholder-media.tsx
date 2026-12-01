import Image from "next/image";
import { Image as ImageGlyph, Play } from "lucide-react";
import type { RefObject } from "react";

type PlaceholderMediaProps = {
  label: string;
  hint?: string;
  src?: string | null;
  kind?: "image" | "video";
  className?: string;
  sizes?: string;
  priority?: boolean;
  poster?: string | null;
  videoRef?: RefObject<HTMLVideoElement | null>;
  muted?: boolean;
  onReady?: () => void;
};

/**
 * Medio real cuando hay `src`; si no, un placeholder elegante
 * con etiqueta y medidas sugeridas. Cambiar el contenido es tan
 * simple como completar `src` en `src/lib/landing-media.ts`.
 *
 * Mientras una imagen o un video carga, la capa tiene un color base
 * opaco (`media-base`): nunca se ve transparente ni un flash negro.
 */
export function PlaceholderMedia({
  label,
  hint,
  src,
  kind = "image",
  className = "",
  sizes = "100vw",
  priority = false,
  poster,
  videoRef,
  muted = true,
  onReady,
}: PlaceholderMediaProps) {
  if (src && kind === "video") {
    return (
      <video
        ref={videoRef}
        className={`media-base h-full w-full object-cover ${className}`}
        autoPlay
        muted={muted}
        loop
        playsInline
        preload="metadata"
        poster={poster ?? undefined}
        onCanPlay={onReady}
        onError={onReady}
        aria-label={label}
      >
        <source src={src} />
      </video>
    );
  }

  if (src) {
    return (
      <span
        className={`media-base relative block h-full w-full overflow-hidden ${className}`}
      >
        <Image
          src={src}
          alt={label}
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover"
        />
      </span>
    );
  }

  const Icon = kind === "video" ? Play : ImageGlyph;

  return (
    <div
      className={`media-placeholder relative h-full w-full overflow-hidden ${className}`}
    >
      <span className="relative z-10 flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-center">
        <span className="flex h-10 w-10 items-center justify-center rounded-full border border-foreground/15 bg-surface/70 text-foreground/70 shadow-sm backdrop-blur-sm">
          <Icon className="h-4 w-4" aria-hidden />
        </span>
        <span className="rounded-full border border-foreground/10 bg-surface/80 px-3 py-1 text-[9px] font-medium uppercase tracking-[0.16em] text-foreground/80">
          {label}
        </span>
        {hint ? (
          <span className="text-[10px] leading-tight text-foreground/55">
            {hint}
          </span>
        ) : null}
      </span>
    </div>
  );
}
