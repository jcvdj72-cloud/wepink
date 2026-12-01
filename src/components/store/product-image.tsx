import Image from "next/image";
import { Sparkles } from "lucide-react";

type ProductImageProps = {
  src?: string | null;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
};

export function ProductImage({
  src,
  alt,
  className = "",
  sizes = "(max-width: 768px) 50vw, 25vw",
  priority = false,
}: ProductImageProps) {
  if (!src) {
    return <ProductPlaceholder name={alt} className={className} />;
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      className={`object-cover ${className}`}
    />
  );
}

export function ProductPlaceholder({
  name,
  className = "",
}: {
  name: string;
  className?: string;
}) {
  const initial = name.trim().charAt(0).toUpperCase() || "B";

  return (
    <div
      aria-hidden
      className={`flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_28%_18%,var(--rose),transparent_58%),radial-gradient(circle_at_82%_82%,var(--primary-soft),transparent_55%)] ${className}`}
    >
      <div className="flex flex-col items-center gap-1.5">
        <span className="flex h-12 w-12 items-center justify-center rounded-full border border-primary/30 bg-surface/60 font-display text-xl text-primary">
          {initial}
        </span>
        <Sparkles className="h-3.5 w-3.5 text-primary/50" aria-hidden />
      </div>
    </div>
  );
}
