"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { toJpeg, toPng } from "html-to-image";
import { Copy, Check, Download, Loader2 } from "lucide-react";
import { RaffleBoard, type BoardRaffle } from "@/components/store/raffle-board";
import { formatBs } from "@/lib/format";

type ProductOption = {
  id: string;
  name: string;
  price: number;
  availability: string;
  images: string[];
};

type Mode = "producto" | "catalogo" | "novedades" | "rifas";
type Format = "vertical" | "square";

const availabilityLabel: Record<string, string> = {
  available: "Disponible",
  made_to_order: "Por encargo",
  sold_out: "Agotado",
};

function readable(hex: string): string {
  const c = hex.replace("#", "");
  const r = parseInt(c.slice(0, 2), 16) || 0;
  const g = parseInt(c.slice(2, 4), 16) || 0;
  const b = parseInt(c.slice(4, 6), 16) || 0;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6 ? "#3B2B33" : "#FFFFFF";
}

function weekdayEs(date: string): string {
  if (!date) return "";
  const d = new Date(`${date}T12:00:00`);
  if (Number.isNaN(d.getTime())) return "";
  const formatted = new Intl.DateTimeFormat("es-BO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "America/La_Paz",
  }).format(d);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

function todayLocal(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function PublicationGenerator({
  products,
  raffles,
  whatsapp,
  storeName,
}: {
  products: ProductOption[];
  raffles: BoardRaffle[];
  whatsapp: string;
  storeName: string;
}) {
  const [mode, setMode] = useState<Mode>("producto");
  const [format, setFormat] = useState<Format>("vertical");
  const [productId, setProductId] = useState(products[0]?.id ?? "");
  const [raffleId, setRaffleId] = useState(raffles[0]?.id ?? "");
  const [date, setDate] = useState(todayLocal());
  const [bg, setBg] = useState("#FFF8FA");
  const accent = "#D4AF37";
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);

  const selected = useMemo(
    () => products.find((p) => p.id === productId) ?? null,
    [products, productId],
  );
  const raffle = useMemo(
    () => raffles.find((r) => r.id === raffleId) ?? null,
    [raffles, raffleId],
  );

  const activeProducts = products.filter((p) => p.images?.[0]);
  const galleryImages =
    mode === "novedades"
      ? activeProducts.slice(0, 4).map((p) => p.images[0])
      : activeProducts.slice(0, 6).map((p) => p.images[0]);

  const title =
    mode === "producto"
      ? selected?.name ?? storeName
      : mode === "catalogo"
        ? "Catálogo"
        : mode === "novedades"
          ? "Novedades"
          : raffle?.title ?? "Rifa";

  const subtitle =
    mode === "producto" && selected
      ? `${availabilityLabel[selected.availability] ?? selected.availability} · Bs. ${selected.price}`
      : mode === "rifas" && raffle
        ? `${formatBs(raffle.price_per_number)} por número · Total ${formatBs(raffle.price_per_number * raffle.total_numbers)}`
        : "Belleza, cuidado y bienestar con amor";

  const posterDate = mode === "rifas" ? raffle?.draw_at?.slice(0, 10) ?? date : date;
  const dateLabel = weekdayEs(posterDate);

  const mainImage =
    mode === "rifas"
      ? raffle?.prize_image_url ?? raffle?.image_url ?? null
      : selected?.images?.[0] ?? activeProducts[0]?.images?.[0] ?? null;

  useEffect(() => {
    let cancelled = false;
    if (!mainImage) return;
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (cancelled) return;
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 1;
        canvas.height = 1;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, 1, 1);
        const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
        const hex = `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
        setBg(hex);
      } catch {
        /* CORS: se mantiene el fondo del tema */
      }
    };
    img.src = mainImage;
    return () => {
      cancelled = true;
    };
  }, [mainImage]);

  const H = format === "vertical" ? 1920 : 1080;
  const scale = 0.33;

  const text = `✨ ${title}\n${subtitle}${dateLabel ? `\n📅 ${dateLabel}` : ""}\n📲 WhatsApp ${whatsapp}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  async function download(kind: "png" | "jpg") {
    const node = exportRef.current;
    if (!node) return;
    setBusy(true);
    try {
      const isRifas = mode === "rifas";
      const options = isRifas
        ? { cacheBust: true, pixelRatio: 2, width: 1080, backgroundColor: "#ffffff" }
        : {
            cacheBust: true,
            pixelRatio: 1,
            width: 1080,
            height: H,
            backgroundColor: bg,
          };
      const dataUrl =
        kind === "png"
          ? await toPng(node, options)
          : await toJpeg(node, { ...options, quality: 0.95 });
      const link = document.createElement("a");
      link.download = `wepink-${mode}-${format}.${kind}`;
      link.href = dataUrl;
      link.click();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <div className="space-y-3 rounded-2xl border border-border bg-surface p-4">
        <label className="block text-sm text-foreground">
          Modo
          <select value={mode} onChange={(e) => setMode(e.target.value as Mode)} className="field mt-1">
            <option value="producto">Producto</option>
            <option value="catalogo">Catálogo</option>
            <option value="novedades">Novedades</option>
            <option value="rifas">Rifas</option>
          </select>
        </label>

        {mode === "producto" || mode === "novedades" ? (
          <label className="block text-sm text-foreground">
            Producto
            <select value={productId} onChange={(e) => setProductId(e.target.value)} className="field mt-1">
              <option value="">— Ninguno —</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </label>
        ) : null}

        {mode === "rifas" ? (
          <label className="block text-sm text-foreground">
            Rifa
            <select value={raffleId} onChange={(e) => setRaffleId(e.target.value)} className="field mt-1">
              {raffles.length === 0 ? <option value="">Sin rifas activas</option> : null}
              {raffles.map((r) => (
                <option key={r.id} value={r.id}>{r.title}</option>
              ))}
            </select>
          </label>
        ) : null}

        {mode !== "rifas" ? (
          <label className="block text-sm text-foreground">
            Fecha
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="field mt-1" />
            {dateLabel ? <span className="mt-1 block text-xs text-muted">{dateLabel}</span> : null}
          </label>
        ) : null}

        <label className="block text-sm text-foreground">
          Formato
          <select value={format} onChange={(e) => setFormat(e.target.value as Format)} className="field mt-1">
            <option value="vertical">Vertical (estado)</option>
            <option value="square">Cuadrado</option>
          </select>
        </label>

        <div className="flex gap-2">
          <button type="button" onClick={copy} className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-foreground text-sm font-semibold text-white active:scale-[0.99]">
            {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
            {copied ? "Copiado" : "Copiar texto"}
          </button>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => download("png")} disabled={busy} className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#D4AF37] text-sm font-semibold text-white disabled:opacity-60">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Download className="h-4 w-4" aria-hidden />}
            PNG
          </button>
          <button type="button" onClick={() => download("jpg")} disabled={busy} className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-border bg-background text-sm font-semibold text-foreground disabled:opacity-60">
            JPG
          </button>
        </div>
      </div>

      <div
        className="w-full overflow-hidden rounded-2xl border border-border"
        style={mode === "rifas" ? undefined : { height: H * scale }}
      >
        <div
          ref={exportRef}
          style={
            mode === "rifas"
              ? { width: "100%", background: "#ffffff" }
              : {
                  width: 1080,
                  height: H,
                  transform: `scale(${scale})`,
                  transformOrigin: "top left",
                  background: `linear-gradient(160deg, ${bg}, ${accent})`,
                  color: readable(bg),
                  display: "flex",
                  flexDirection: "column",
                  padding: 72,
                  boxSizing: "border-box",
                }
          }
        >
          {mode === "rifas" && raffle ? (
            <RaffleBoard raffle={raffle} />
          ) : (
            <>
              <p
                style={{
                  fontSize: 34,
                  letterSpacing: 6,
                  textTransform: "uppercase",
                  opacity: 0.85,
                }}
              >
                {storeName}
              </p>
              <p
                style={{
                  fontSize: 96,
                  fontWeight: 800,
                  lineHeight: 1.05,
                  marginTop: 12,
                }}
              >
                {title}
              </p>
              <p style={{ fontSize: 40, marginTop: 8, opacity: 0.9 }}>
                {subtitle}
              </p>

              <div
                style={{
                  flex: 1,
                  marginTop: 32,
                  display: "flex",
                  gap: 16,
                  overflow: "hidden",
                }}
              >
                {mode === "producto" || mode === "rifas" ? (
                  mainImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={mainImage}
                      alt=""
                      crossOrigin="anonymous"
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        borderRadius: 28,
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: "100%",
                        height: "100%",
                        borderRadius: 28,
                        background: "rgba(255,255,255,0.35)",
                      }}
                    />
                  )
                ) : (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: 16,
                      width: "100%",
                    }}
                  >
                    {galleryImages.slice(0, 4).map((src, i) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={i}
                        src={src}
                        alt=""
                        crossOrigin="anonymous"
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                          borderRadius: 24,
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>

              {dateLabel ? (
                <p style={{ fontSize: 38, marginTop: 24, fontWeight: 600 }}>
                  📅 {dateLabel}
                </p>
              ) : null}
              <p style={{ fontSize: 40, marginTop: 12, fontWeight: 700 }}>
                📲 WhatsApp {whatsapp}
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}