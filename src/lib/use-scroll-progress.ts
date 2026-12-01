"use client";

import { useEffect, useRef, type RefObject } from "react";

/**
 * Progreso de scroll de una sección alta (0 al entrar, 1 al salir).
 * Lee y escribe una sola vez por frame, sin dependencias externas.
 */
export function useSectionProgress<T extends HTMLElement>(
  onProgress: (progress: number, element: T) => void,
): RefObject<T | null> {
  const ref = useRef<T>(null);
  const callback = useRef(onProgress);

  useEffect(() => {
    callback.current = onProgress;
  });

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    let frame = 0;

    const update = () => {
      frame = 0;
      const rect = element.getBoundingClientRect();
      const distance = rect.height - window.innerHeight;
      const progress =
        distance > 0
          ? Math.min(Math.max(-rect.top / distance, 0), 1)
          : 0;
      callback.current(progress, element);
    };

    const request = () => {
      if (frame === 0) frame = window.requestAnimationFrame(update);
    };

    request();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);

    return () => {
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
      if (frame !== 0) window.cancelAnimationFrame(frame);
    };
  }, []);

  return ref;
}

/**
 * Parallax vertical suave. Escribe `--parallax-y` en el elemento
 * y el CSS lo aplica con `transform` (sin tocar el layout).
 */
export function useParallax<T extends HTMLElement>(
  strength = 26,
): RefObject<T | null> {
  const ref = useRef<T>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;

    const update = () => {
      frame = 0;
      const rect = element.getBoundingClientRect();
      const viewport = window.innerHeight;

      if (rect.bottom < -240 || rect.top > viewport + 240) return;

      const center = rect.top + rect.height / 2;
      const offset = (center - viewport / 2) / (viewport / 2 + rect.height / 2);
      const clamped = Math.min(Math.max(offset, -1), 1);

      element.style.setProperty(
        "--parallax-y",
        `${(clamped * strength).toFixed(2)}px`,
      );
    };

    const request = () => {
      if (frame === 0) frame = window.requestAnimationFrame(update);
    };

    request();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);

    return () => {
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
      if (frame !== 0) window.cancelAnimationFrame(frame);
    };
  }, [strength]);

  return ref;
}
