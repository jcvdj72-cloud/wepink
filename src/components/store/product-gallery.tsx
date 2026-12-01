"use client";

import { useState } from "react";
import { ProductImage } from "./product-image";

export function ProductGallery({
  images,
  name,
}: {
  images: string[];
  name: string;
}) {
  const [index, setIndex] = useState(0);
  const total = images.length;
  const current = images[index] ?? null;

  return (
    <div>
      {/* Foto principal sin vista ampliada (el zoom a pantalla completa fue retirado) */}
      <div className="relative block aspect-square w-full overflow-hidden rounded-[1.5rem] border border-border bg-rose/20">
        <ProductImage
          src={current}
          alt={name}
          priority
          sizes="(max-width: 768px) 100vw, 50vw"
        />
      </div>

      {total > 1 ? (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {images.map((src, position) => (
            <button
              key={`${src}-${position}`}
              type="button"
              onClick={() => setIndex(position)}
              aria-label={`Ver foto ${position + 1}`}
              className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                position === index
                  ? "border-primary"
                  : "border-transparent opacity-80"
              }`}
            >
              <ProductImage src={src} alt={`${name} ${position + 1}`} sizes="64px" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}