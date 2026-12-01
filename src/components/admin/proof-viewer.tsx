"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { createPortal } from "react-dom";
import { X, ZoomIn } from "lucide-react";

type Transform = { scale: number; x: number; y: number };

const MIN_SCALE = 1;
const MAX_SCALE = 4;
const DOUBLE_TAP_MS = 300;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function ProofViewer({
  src,
  onClose,
}: {
  src: string;
  onClose: () => void;
}) {
  const [zoomed, setZoomed] = useState(false);
  const [transform, setTransform] = useState<Transform>({
    scale: 1,
    x: 0,
    y: 0,
  });

  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef({
    startDist: 0,
    startScale: 1,
    startX: 0,
    startY: 0,
    startPanX: 0,
    startPanY: 0,
    moved: false,
  });
  const lastTap = useRef(0);

  const reset = useCallback(() => {
    setTransform({ scale: 1, x: 0, y: 0 });
  }, []);

  function openZoom() {
    reset();
    setZoomed(true);
  }

  const closeZoom = useCallback(() => {
    reset();
    setZoomed(false);
  }, [reset]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (zoomed) closeZoom();
      else onClose();
    }
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [zoomed, onClose, closeZoom]);

  function pointerDistance(): number {
    const points = [...pointers.current.values()];
    if (points.length < 2) return 0;
    return Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture?.(event.pointerId);
    pointers.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });

    if (pointers.current.size === 1) {
      gesture.current = {
        startDist: 0,
        startScale: transform.scale,
        startX: event.clientX,
        startY: event.clientY,
        startPanX: transform.x,
        startPanY: transform.y,
        moved: false,
      };
    } else if (pointers.current.size === 2) {
      gesture.current.startDist = pointerDistance();
      gesture.current.startScale = transform.scale;
      gesture.current.startPanX = transform.x;
      gesture.current.startPanY = transform.y;
    }
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });

    if (pointers.current.size >= 2) {
      const distance = pointerDistance();
      if (gesture.current.startDist > 0) {
        const nextScale = clamp(
          gesture.current.startScale * (distance / gesture.current.startDist),
          MIN_SCALE,
          MAX_SCALE,
        );
        setTransform((current) => ({ ...current, scale: nextScale }));
      }
      return;
    }

    const dx = event.clientX - gesture.current.startX;
    const dy = event.clientY - gesture.current.startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      gesture.current.moved = true;
    }
    if (transform.scale > 1) {
      setTransform((current) => ({
        ...current,
        x: gesture.current.startPanX + dx,
        y: gesture.current.startPanY + dy,
      }));
    }
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    pointers.current.delete(event.pointerId);

    const remaining = [...pointers.current.values()][0];
    if (remaining) {
      gesture.current.startX = remaining.x;
      gesture.current.startY = remaining.y;
      gesture.current.startPanX = transform.x;
      gesture.current.startPanY = transform.y;
      gesture.current.startDist = 0;
      return;
    }

    const now = Date.now();
    if (!gesture.current.moved && now - lastTap.current < DOUBLE_TAP_MS) {
      setTransform((current) =>
        current.scale > 1
          ? { scale: 1, x: 0, y: 0 }
          : { scale: 2.5, x: 0, y: 0 },
      );
      lastTap.current = 0;
    } else {
      lastTap.current = now;
    }
  }

  if (typeof document === "undefined") return null;

  return createPortal(
    <>
      <div
        className="fixed inset-0 z-[70] flex items-center justify-center bg-foreground/60 p-4 backdrop-blur-sm"
        onClick={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Comprobante de pago"
          className="animate-float-in flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-[1.75rem] border border-border bg-surface shadow-2xl"
        >
          <div className="flex items-center justify-between gap-3 border-b border-border/70 px-5 py-4">
            <p className="font-display text-base text-foreground">
              Comprobante de pago
            </p>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-border/50 text-muted transition active:scale-95"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>

          <button
            type="button"
            onClick={openZoom}
            aria-label="Ver comprobante a pantalla completa"
            className="relative flex min-h-0 flex-1 items-center justify-center bg-background/60 p-3"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt="Comprobante de pago"
              className="max-h-[62dvh] w-auto max-w-full rounded-xl object-contain"
            />
            <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-foreground/75 px-3 py-1.5 text-[11px] font-medium text-white backdrop-blur">
              <ZoomIn className="h-3.5 w-3.5" aria-hidden />
              Ampliar
            </span>
          </button>
        </div>
      </div>

      {zoomed ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Comprobante ampliado"
          className="fixed inset-0 z-[80] flex flex-col bg-black"
        >
          <div className="flex items-center justify-between px-4 py-3 text-white">
            <p className="text-sm font-medium">Comprobante de pago</p>
            <button
              type="button"
              onClick={closeZoom}
              aria-label="Cerrar vista ampliada"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 transition active:scale-95"
            >
              <X className="h-5 w-5" aria-hidden />
            </button>
          </div>

          <div
            className="relative flex flex-1 items-center justify-center overflow-hidden"
            style={{ touchAction: "none" }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt="Comprobante de pago ampliado"
              draggable={false}
              className="max-h-full max-w-full select-none object-contain"
              style={{
                transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`,
                transformOrigin: "center",
              }}
            />
          </div>

          <p className="px-4 pb-4 text-center text-[11px] text-white/70">
            Usa dos dedos para acercar y arrastra para mover. Toca dos veces
            para restablecer.
          </p>
        </div>
      ) : null}
    </>,
    document.body,
  );
}