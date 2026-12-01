"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toPng } from "html-to-image";
import {
  Loader2,
  Save,
  Download,
  Pencil,
  X,
  Crown,
  AlertTriangle,
  Trash2,
  PackagePlus,
} from "lucide-react";
import {
  resizeRaffleNumbers,
  setRaffleNumberStatus,
  updateRaffle,
  getReservationProofUrl,
  setRaffleNumberBuyer,
  drawRaffleWinners,
  deleteRaffle,
  type RafflePatch,
} from "@/app/admin/rifas/actions";
import { RaffleBoard, type BoardRaffle } from "@/components/store/raffle-board";
import { formatBs } from "@/lib/format";
import type { RaffleStatus } from "@/types/database.types";
import { WinnerCelebration, type CelebrationWinner } from "@/components/winner-celebration";
import {
  RafflePetalPicker,
  matchRafflePreset,
  type RaffleColors,
} from "./raffle-petal-picker";
import { PrizeImageField } from "./prize-image-field";
import { ProofViewer } from "./proof-viewer";
import { ConfirmDialog } from "./confirm-dialog";
import { DrawDialog } from "./draw-dialog";
import { QuickProductForm } from "./quick-product-form";

type RaffleNumber = {
  id: string;
  number: number;
  status: string;
  buyer_name: string | null;
  buyer_phone: string | null;
  reservation_id: string | null;
};

type ProductLite = { id: string; name: string; image_url: string | null };

type RaffleFull = {
  id: string;
  title: string;
  description: string | null;
  rules: string | null;
  image_url: string | null;
  prize_image_url: string | null;
  product_id: string | null;
  price_per_number: number;
  total_numbers: number;
  draw_at: string | null;
  status: string;
  show_buyer_names: boolean;
  occupied_display: string;
  occupied_emoji: string;
  columns_count: number;
  card_bg: string;
  accent: string;
  available_color: string;
  reserved_color: string;
  paid_color: string;
  winners_count: number;
  winning_numbers: number[];
  drawn_at: string | null;
};

const STATUS_LABEL: Record<string, string> = {
  active: "Activa",
  finished: "Finalizada",
  draft: "Borrador",
  cancelled: "Cancelada",
};

const EMOJIS = ["💖", "✨", "🌸", "👑", "🎀", "🔒", "💅", "⭐"];
const PRESETS = [25, 30, 50, 100];

function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function RaffleCard({
  raffle,
  numbers,
  products,
}: {
  raffle: RaffleFull;
  numbers: RaffleNumber[];
  products: ProductLite[];
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState<null | "resize" | "unlock" | "delete">(null);
  const [deleting, setDeleting] = useState(false);
  const [resizeTarget, setResizeTarget] = useState<number | null>(null);
  const [drawOpen, setDrawOpen] = useState(false);
  const [celebration, setCelebration] = useState<CelebrationWinner[] | null>(
    null,
  );
  const [proofUrl, setProofUrl] = useState<string | null>(null);
  const [buyerNumber, setBuyerNumber] = useState<number | null>(null);
  const [buyerName, setBuyerName] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [productList, setProductList] = useState<ProductLite[]>(products);
  const [productModalOpen, setProductModalOpen] = useState(false);
  const boardRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const [form, setForm] = useState({
    title: raffle.title,
    description: raffle.description ?? "",
    rules: raffle.rules ?? "",
    price: String(raffle.price_per_number),
    drawAt: toLocalInput(raffle.draw_at),
    productId: raffle.product_id ?? "",
    prizeImageUrl: raffle.prize_image_url ?? "",
    columns: raffle.columns_count,
    cardBg: raffle.card_bg,
    accent: raffle.accent,
    availableColor: raffle.available_color,
    reservedColor: raffle.reserved_color,
    paidColor: raffle.paid_color,
    occupiedDisplay: raffle.occupied_display,
    occupiedEmoji: raffle.occupied_emoji,
    showBuyerNames: raffle.show_buyer_names,
    total: raffle.total_numbers,
    winnersCount: raffle.winners_count ?? 1,
    status: raffle.status,
  });

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const selectedPreset = matchRafflePreset({
    cardBg: form.cardBg,
    accent: form.accent,
    availableColor: form.availableColor,
    reservedColor: form.reservedColor,
    paidColor: form.paidColor,
  });

  const board: BoardRaffle = useMemo(
    () => ({
      id: raffle.id,
      title: form.title,
      description: form.description,
      rules: form.rules,
      image_url: raffle.image_url,
      prize_image_url: form.prizeImageUrl || null,
      price_per_number: Number(form.price) || 0,
      total_numbers: form.total,
      draw_at: raffle.draw_at,
      status: raffle.status,
      columns_count: form.columns,
      card_bg: form.cardBg,
      accent: form.accent,
      available_color: form.availableColor,
      reserved_color: form.reservedColor,
      paid_color: form.paidColor,
      occupied_display: form.occupiedDisplay,
      occupied_emoji: form.occupiedEmoji,
      winners_count: form.winnersCount,
      winning_numbers: raffle.winning_numbers,
      drawn_at: raffle.drawn_at,
      numbers: numbers.map((n) => ({
        number: n.number,
        status: n.status,
        buyer_name: n.buyer_name,
        buyer_phone: n.buyer_phone,
      })),
    }),
    [form, numbers, raffle.id, raffle.image_url, raffle.draw_at, raffle.status, raffle.winning_numbers, raffle.drawn_at],
  );

  function applyColors(colors: RaffleColors) {
    setForm((prev) => ({
      ...prev,
      cardBg: colors.cardBg,
      accent: colors.accent,
      availableColor: colors.availableColor,
      reservedColor: colors.reservedColor,
      paidColor: colors.paidColor,
    }));
  }

  function save() {
    setError(null);
    setSaved(false);
    const patch: RafflePatch = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      rules: form.rules.trim() || null,
      price_per_number: Number(form.price) || 0,
      draw_at: form.drawAt ? new Date(form.drawAt).toISOString() : null,
      product_id: form.productId || null,
      prize_image_url: form.prizeImageUrl.trim() || null,
      columns_count: form.columns,
      card_bg: form.cardBg,
      accent: form.accent,
      available_color: form.availableColor,
      reserved_color: form.reservedColor,
      paid_color: form.paidColor,
      occupied_display: form.occupiedDisplay,
      occupied_emoji: form.occupiedEmoji,
      show_buyer_names: form.showBuyerNames,
      status: form.status as RaffleStatus,
    };
    startTransition(async () => {
      const result = await updateRaffle(raffle.id, patch);
      if (!result.ok) setError(result.error ?? "No se pudo guardar.");
      else {
        setSaved(true);
        setEditing(false);
        router.refresh();
      }
    });
  }

  function applyResize(total: number) {
    setError(null);
    setForm((prev) => ({ ...prev, total }));
    startTransition(async () => {
      const result = await resizeRaffleNumbers(raffle.id, total);
      if (!result.ok) {
        setError(result.error ?? "No se pudo redimensionar.");
        setForm((prev) => ({ ...prev, total: raffle.total_numbers }));
      } else {
        router.refresh();
      }
    });
  }

  function resize(total: number) {
    if (total === raffle.total_numbers) return;
    if (total < raffle.total_numbers) {
      setResizeTarget(total);
      setConfirm("resize");
      return;
    }
    applyResize(total);
  }

  function openDraw() {
    if (raffle.status !== "active" || paidCount < 1) return;
    setDrawOpen(true);
  }

  function applyDraw(count: number) {
    setDrawOpen(false);
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const result = await drawRaffleWinners(raffle.id, count);
      if (!result.ok) {
        setError(result.error ?? "No se pudo sortear.");
        return;
      }
      const winners = result.winners ?? [];
      setCelebration(
        winners.map((w) => ({ number: w.number, name: w.buyer_name })),
      );
      setNotice(
        winners.length === 1
          ? `Ganador: número ${winners[0].number}.`
          : `Ganadores: ${winners.map((w) => w.number).join(", ")}.`,
      );
      router.refresh();
    });
  }

  function unlock() {
    setConfirm(null);
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const result = await updateRaffle(raffle.id, { status: "active" });
      if (!result.ok) {
        setError(result.error ?? "No se pudo desbloquear.");
        return;
      }
      setCelebration(null);
      setEditing(false);
      setNotice("Rifa desbloqueada. Ya puedes editarla o volver a sortear.");
      router.refresh();
    });
  }

  function removeRaffle() {
    setError(null);
    setDeleting(true);
    startTransition(async () => {
      const result = await deleteRaffle(raffle.id);
      setDeleting(false);
      if (!result.ok) {
        setError(result.error ?? "No se pudo eliminar la rifa.");
        setConfirm(null);
        return;
      }
      setConfirm(null);
      router.refresh();
    });
  }

  async function downloadBoard() {
    const node = boardRef.current;
    if (!node) return;
    setError(null);
    startTransition(async () => {
      try {
        const dataUrl = await toPng(node, {
          cacheBust: true,
          pixelRatio: 2,
          width: 1080,
          backgroundColor: raffle.card_bg || "#FFFFFF",
        });
        const link = document.createElement("a");
        link.download = `rifa-${raffle.id.slice(0, 6)}.png`;
        link.href = dataUrl;
        link.click();
      } catch {
        setError("No se pudo exportar la cartilla.");
      }
    });
  }

  function sellNumber(status: "reserved" | "paid") {
    if (buyerNumber == null) return;
    setError(null);
    startTransition(async () => {
      const result = await setRaffleNumberBuyer(
        raffle.id,
        buyerNumber,
        buyerName,
        buyerPhone,
        status,
      );
      if (!result.ok) setError(result.error ?? "No se pudo guardar.");
      else {
        setBuyerNumber(null);
        setBuyerName("");
        setBuyerPhone("");
        setNotice(`Número ${buyerNumber} ${status === "paid" ? "pagado" : "apartado"}.`);
        router.refresh();
      }
    });
  }

  function verComprobante(reservationId: string) {
    setError(null);
    setProofUrl(null);
    startTransition(async () => {
      const url = await getReservationProofUrl(reservationId);
      if (!url) setError("No se pudo abrir el comprobante.");
      else setProofUrl(url);
    });
  }

  function setStatus(number: number, status: "available" | "paid") {
    setError(null);
    startTransition(async () => {
      const result = await setRaffleNumberStatus(raffle.id, number, status);
      if (!result.ok) setError(result.error ?? "No se pudo actualizar el número.");
      else router.refresh();
    });
  }

  const managed = numbers.filter((n) => n.status !== "available");
  const available = numbers.length - managed.length;
  const paidCount = numbers.filter((n) => n.status === "paid").length;
  const winnerNumbers = raffle.winning_numbers ?? [];
  const winnerList: CelebrationWinner[] = winnerNumbers.map((number) => ({
    number,
    name: numbers.find((n) => n.number === number)?.buyer_name ?? null,
  }));
  const canDraw = raffle.status === "active" && paidCount > 0;
  const locked = raffle.status === "finished";

  if (locked) {
    return (
      <article className="relative overflow-hidden rounded-2xl border border-border bg-surface shadow-soft">
        <div className="absolute right-3 top-3 z-10 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setConfirm("delete")}
            aria-label="Eliminar rifa"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#b3264a] bg-[#b3264a] text-white shadow-md transition active:scale-95"
          >
            <Trash2 className="h-5 w-5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => setConfirm("unlock")}
            className="inline-flex h-9 items-center gap-1 rounded-full bg-[#b3264a] px-3 text-[11px] font-semibold text-white shadow-sm transition active:scale-95"
          >
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden />
            ¿Problemas?
          </button>
        </div>

        <div
          className="border-b border-border/70 p-4 pr-24"
          style={{ backgroundColor: form.cardBg }}
        >
          <p className="text-[10px] uppercase tracking-[0.22em] text-muted">
            Rifa finalizada
          </p>
          <h2 className="truncate font-display text-lg text-foreground">
            {form.title || "Sin título"}
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            {formatBs(Number(form.price) || 0)} por número · Total{" "}
            {formatBs((Number(form.price) || 0) * form.total)}
          </p>
        </div>

        <div className="space-y-3 p-4">
          <RaffleBoard raffle={board} />

          {winnerList.length > 0 ? (
            <div className="rounded-2xl border-2 border-[#D4AF37] bg-[#D4AF37]/15 p-4 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-muted">
                Resultado
              </p>
              <p className="mt-0.5 font-display text-xl text-foreground">
                🏆 {winnerList.length > 1 ? "Números ganadores" : "Número ganador"}
              </p>
              <div className="mt-2 flex flex-wrap justify-center gap-2">
                {winnerList.map((winner) => (
                  <span
                    key={winner.number}
                    className="rounded-2xl bg-foreground px-4 py-2 text-center text-white"
                  >
                    <span className="block font-display text-3xl leading-none">
                      {winner.number}
                    </span>
                    {winner.name ? (
                      <span className="mt-1 block text-xs font-medium">
                        {winner.name}
                      </span>
                    ) : null}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted">Esta rifa está finalizada.</p>
          )}

          {error ? (
            <p role="alert" className="text-xs text-[#8a2f4b]">
              {error}
            </p>
          ) : null}
        </div>

        <ConfirmDialog
          open={confirm === "unlock"}
          title="Desbloquear rifa"
          description="Se borrará el resultado anterior y la rifa volverá a estar activa para editar o volver a sortear."
          confirmLabel="Desbloquear"
          danger
          onConfirm={unlock}
          onCancel={() => setConfirm(null)}
        />
        <ConfirmDialog
          open={confirm === "delete"}
          title="Eliminar rifa"
          description={`Se borrará “${raffle.title}” y todos sus números. No se puede deshacer.`}
          confirmLabel="Eliminar"
          pendingLabel="Eliminando..."
          danger
          pending={deleting}
          onConfirm={removeRaffle}
          onCancel={() => setConfirm(null)}
        />

        {celebration ? (
          <WinnerCelebration
            winners={celebration}
            title={raffle.title}
            onClose={() => setCelebration(null)}
          />
        ) : null}
      </article>
    );
  }

  return (
    <article className="overflow-hidden rounded-2xl border border-border bg-surface shadow-soft">
      <div
        className="flex items-start justify-between gap-3 border-b border-border/70 p-4"
        style={{ backgroundColor: form.cardBg }}
      >
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-[0.22em] text-muted">Rifa</p>
          <h2 className="truncate font-display text-lg text-foreground">
            {form.title || "Sin título"}
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            {formatBs(Number(form.price) || 0)} por número · Total{" "}
            {formatBs((Number(form.price) || 0) * form.total)}
          </p>
          <p className="text-[11px] text-muted">
            {form.total} números · {available} disponibles
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span
            className="rounded-full px-2.5 py-1 text-[11px] font-semibold text-white"
            style={{ backgroundColor: form.accent }}
          >
            {STATUS_LABEL[raffle.status] ?? raffle.status}
          </span>
          <button
            type="button"
            onClick={() => setEditing((value) => !value)}
            aria-expanded={editing}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-xs font-semibold text-foreground transition active:scale-95"
          >
            {editing ? (
              <X className="h-3.5 w-3.5" aria-hidden />
            ) : (
              <Pencil className="h-3.5 w-3.5" aria-hidden />
            )}
            {editing ? "Cerrar" : "Editar rifa"}
          </button>
          <button
            type="button"
            onClick={() => setConfirm("delete")}
            aria-label="Eliminar rifa"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#b3264a] bg-[#b3264a] text-white shadow-md transition active:scale-95"
          >
            <Trash2 className="h-5 w-5" aria-hidden />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 p-4 lg:grid-cols-2">
        <div className={editing ? "space-y-3" : "hidden"}>
          <label className="block text-sm text-foreground">
            Título
            <input
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
              className="field mt-1"
            />
          </label>
          <label className="block text-sm text-foreground">
            Descripción
            <textarea
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              rows={2}
              className="field mt-1"
            />
          </label>
          <label className="block text-sm text-foreground">
            Reglas / notas
            <textarea
              value={form.rules}
              onChange={(e) => set("rules", e.target.value)}
              rows={2}
              className="field mt-1"
            />
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="text-sm text-foreground">
              Precio por rifa
              <input
                type="number"
                min={0}
                step="0.01"
                value={form.price}
                onChange={(e) => set("price", e.target.value)}
                className="field mt-1"
              />
              <span className="mt-0.5 block text-[11px] font-normal text-muted">
                Costo de cada número
              </span>
            </label>
            <label className="text-sm text-foreground">
              Fecha del sorteo (opcional)
              <input
                type="datetime-local"
                value={form.drawAt}
                onChange={(e) => set("drawAt", e.target.value)}
                className="field mt-1"
              />
              <span className="mt-0.5 block text-[11px] font-normal text-muted">
                Te recomendamos indicarla para llevar un mejor control del sorteo.
              </span>
            </label>
          </div>

          <label className="block text-sm text-foreground">
            Estado de la rifa
            <select
              value={form.status}
              onChange={(e) => set("status", e.target.value as RaffleStatus)}
              className="field mt-1"
            >
              <option value="active">Activa</option>
              <option value="finished">Finalizada / Sorteada</option>
              <option value="draft">Borrador</option>
              <option value="cancelled">Cancelada</option>
            </select>
          </label>

          <label className="block text-sm text-foreground">
            Producto
            <div className="mt-1 flex gap-2">
              <select
                value={form.productId}
                onChange={(e) => set("productId", e.target.value)}
                className="field flex-1"
              >
                <option value="">— Ninguno —</option>
                {productList.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setProductModalOpen(true)}
                aria-label="Nuevo producto"
                className="inline-flex h-12 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-primary/40 bg-primary/10 px-4 text-sm font-semibold text-primary transition active:scale-95"
              >
                <PackagePlus className="h-4 w-4" aria-hidden />
                <span>Nuevo</span>
              </button>
            </div>
          </label>

          <PrizeImageField
            label="Foto del premio"
            value={form.prizeImageUrl}
            onChange={(url) => set("prizeImageUrl", url)}
          />

          <div>
            <p className="text-sm font-medium text-foreground">Cantidad de números</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => resize(p)}
                  disabled={pending}
                  className="h-9 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground disabled:opacity-60"
                >
                  {p}
                </button>
              ))}
              <input
                type="number"
                min={1}
                value={form.total}
                onChange={(e) => set("total", Number(e.target.value))}
                className="field h-9 w-24"
              />
              <button
                type="button"
                onClick={() => resize(form.total)}
                disabled={pending}
                className="h-9 rounded-lg bg-foreground px-3 text-xs font-semibold text-white disabled:opacity-60"
              >
                Aplicar
              </button>
            </div>
          </div>

          {null}

          <div>
            <p className="text-sm font-medium text-foreground">Columnas</p>
            <div className="mt-1 flex gap-1.5">
              {[5, 10].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => set("columns", c)}
                  className={`h-9 rounded-lg px-3 text-xs font-semibold transition active:scale-95 ${
                    form.columns === c
                      ? "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]"
                      : "border border-border bg-background text-foreground"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-sm font-medium text-foreground">Colores de la rifa</p>
            <p className="mt-0.5 text-xs text-muted">
              Toca un pétalo para elegir el estilo de la cartilla.
            </p>
            <div className="mt-2">
              <RafflePetalPicker selectedId={selectedPreset} onSelect={applyColors} />
            </div>

            <details className="mt-2 rounded-xl border border-border bg-background/60 p-3">
              <summary className="cursor-pointer text-xs font-semibold text-foreground">
                Ajustar colores manualmente
              </summary>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {([
                  ["cardBg", "Fondo"],
                  ["accent", "Acento"],
                  ["availableColor", "Disponibles"],
                  ["reservedColor", "Reservados"],
                  ["paidColor", "Pagados"],
                ] as const).map(([key, label]) => (
                  <label key={key} className="text-xs text-muted">
                    {label}
                    <input
                      type="color"
                      value={form[key]}
                      onChange={(e) => set(key, e.target.value)}
                      className="mt-1 h-9 w-full cursor-pointer rounded-lg border border-border bg-background"
                    />
                  </label>
                ))}
              </div>
            </details>
          </div>

          <div>
            <p className="text-sm font-medium text-foreground">
              Números ocupados: mostrar
            </p>
            <div className="mt-1 flex gap-1.5">
              {(["name", "emoji"] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => set("occupiedDisplay", d)}
                  className={`h-9 rounded-lg px-3 text-xs font-semibold transition active:scale-95 ${
                    form.occupiedDisplay === d
                      ? "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]"
                      : "border border-border bg-background text-foreground"
                  }`}
                >
                  {d === "name" ? "Nombre" : "Emoticón"}
                </button>
              ))}
            </div>
            {form.occupiedDisplay === "emoji" ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {EMOJIS.map((e) => (
                  <button
                    key={e}
                    type="button"
                    onClick={() => set("occupiedEmoji", e)}
                    className={`h-9 w-9 rounded-lg border text-lg transition active:scale-95 ${
                      form.occupiedEmoji === e
                        ? "border-foreground bg-primary/10"
                        : "border-border bg-background"
                    }`}
                  >
                    {e}
                  </button>
                ))}
                <input
                  value={form.occupiedEmoji}
                  onChange={(e) => set("occupiedEmoji", e.target.value)}
                  className="field h-9 w-20"
                />
              </div>
            ) : null}
          </div>

          <label className="flex items-center gap-2 text-sm text-foreground">
            <input
              type="checkbox"
              checked={form.showBuyerNames}
              onChange={(e) => set("showBuyerNames", e.target.checked)}
            />
            Mostrar nombre real en la cartilla pública
          </label>

          <button
            type="button"
            onClick={save}
            disabled={pending}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-4 text-sm font-semibold text-white transition active:scale-[0.99] disabled:opacity-60 sm:w-auto"
          >
            {pending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            ) : (
              <Save className="h-4 w-4" aria-hidden />
            )}
            Guardar cambios
          </button>
          {saved ? <p className="text-xs text-[#1f7a45]">Guardado.</p> : null}
          {error ? (
            <p role="alert" className="text-xs text-[#8a2f4b]">
              {error}
            </p>
          ) : null}
        </div>

        <div className="space-y-3">
          <p className="text-sm font-semibold text-foreground">Vista previa</p>
          <div ref={boardRef}>
            <RaffleBoard
              raffle={board}
              admin
              onNumberClick={(n) => {
                setBuyerNumber(n);
                setBuyerName("");
                setBuyerPhone("");
              }}
            />
          </div>

          {buyerNumber != null ? (
            <div className="space-y-2 rounded-xl border border-border bg-background/60 p-3">
              <p className="text-sm font-semibold text-foreground">
                Número {buyerNumber}
              </p>
              <input
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                placeholder="Nombre de la clienta"
                className="field h-10"
              />
              <input
                value={buyerPhone}
                onChange={(e) => setBuyerPhone(e.target.value)}
                placeholder="WhatsApp (opcional)"
                inputMode="tel"
                className="field h-10"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => sellNumber("reserved")}
                  disabled={pending}
                  className="h-10 flex-1 rounded-lg bg-primary text-xs font-semibold text-[var(--on-primary)] disabled:opacity-60"
                >
                  Apartar
                </button>
                <button
                  type="button"
                  onClick={() => sellNumber("paid")}
                  disabled={pending}
                  className="h-10 flex-1 rounded-lg bg-[#1f7a45] text-xs font-semibold text-white disabled:opacity-60"
                >
                  Pagado
                </button>
                <button
                  type="button"
                  onClick={() => setBuyerNumber(null)}
                  className="h-10 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground"
                >
                  Cancelar
                </button>
              </div>
            </div>
          ) : null}

          <button
            type="button"
            onClick={() => downloadBoard()}
            disabled={pending}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#D4AF37] text-sm font-semibold text-white disabled:opacity-60"
          >
            {pending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            ) : (
              <Download className="h-4 w-4" aria-hidden />
            )}
            Generar imagen
          </button>

          <p className="text-xs text-muted">
            {available} disponibles · {managed.length} tomados
          </p>

          {notice ? <p className="text-xs text-[#1f7a45]">{notice}</p> : null}

          <button
            type="button"
            onClick={openDraw}
            disabled={pending || !canDraw}
            className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-[#b3264a] px-4 text-sm font-semibold text-white transition active:scale-[0.99] disabled:opacity-50 sm:w-auto"
          >
            <Crown className="h-4 w-4" aria-hidden />
            Sortear / elegir ganadores
          </button>
          <p className="text-[11px] text-muted">{paidCount} pagados</p>

          {managed.length > 0 ? (
            <div className="space-y-1.5 border-t border-border/70 pt-2">
              {managed.map((n) => (
                <div
                  key={n.id}
                  className="flex items-center justify-between gap-2 text-xs"
                >
                  <span className="min-w-0 truncate text-foreground">
                    Número {n.number} ·{" "}
                    {n.status === "paid" ? "Pagado" : "Reservado"}
                    {n.buyer_name ? ` · ${n.buyer_name}` : ""}
                  </span>
                  <span className="flex shrink-0 gap-1.5">
                    {n.reservation_id ? (
                      <button
                        type="button"
                        onClick={() =>
                          verComprobante(n.reservation_id as string)
                        }
                        disabled={pending}
                        className="rounded-lg border border-border bg-background px-2.5 py-1 text-[11px] font-semibold text-foreground disabled:opacity-60"
                      >
                        Comprobante
                      </button>
                    ) : null}
                    {n.status !== "paid" ? (
                      <button
                        type="button"
                        onClick={() => setStatus(n.number, "paid")}
                        disabled={pending}
                        className="rounded-lg bg-[#1f7a45] px-2.5 py-1 text-[11px] font-semibold text-white disabled:opacity-60"
                      >
                        Pagado
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => setStatus(n.number, "available")}
                      disabled={pending}
                      className="rounded-lg border border-border bg-background px-2.5 py-1 text-[11px] font-semibold text-foreground disabled:opacity-60"
                    >
                      Liberar
                    </button>
                  </span>
                </div>
              ))}
            </div>
          ) : null}

          {proofUrl ? (
            <ProofViewer src={proofUrl} onClose={() => setProofUrl(null)} />
          ) : null}

          {null}
          <ConfirmDialog
            open={confirm === "resize"}
            title="Reducir cantidad"
            description={`Se quitarán los números disponibles por encima de ${resizeTarget ?? raffle.total_numbers}. Esta acción no se puede deshacer.`}
            confirmLabel="Reducir"
            danger
            onConfirm={() => {
              if (resizeTarget != null) applyResize(resizeTarget);
              setConfirm(null);
            }}
            onCancel={() => setConfirm(null)}
          />
          <ConfirmDialog
            open={confirm === "delete"}
            title="Eliminar rifa"
            description={`Se borrará “${raffle.title}” y todos sus números. No se puede deshacer.`}
            confirmLabel="Eliminar"
            pendingLabel="Eliminando..."
            danger
            pending={deleting}
            onConfirm={removeRaffle}
            onCancel={() => setConfirm(null)}
          />
          <DrawDialog
            open={drawOpen}
            paidCount={paidCount}
            defaultCount={form.winnersCount}
            pending={pending}
            onConfirm={applyDraw}
            onCancel={() => setDrawOpen(false)}
          />

          {celebration ? (
            <WinnerCelebration
              winners={celebration}
              title={raffle.title}
              onClose={() => setCelebration(null)}
            />
          ) : null}

          {error && !editing ? (
            <p role="alert" className="text-xs text-[#8a2f4b]">
              {error}
            </p>
          ) : null}
        </div>
      </div>
    {null}
    <QuickProductForm
      open={productModalOpen}
      onClose={() => setProductModalOpen(false)}
      onCreated={(newId, newName) => {
        setProductList((prev) =>
          prev.some((p) => p.id === newId)
            ? prev
            : [...prev, { id: newId, name: newName, image_url: null }],
        );
        set("productId", newId);
        setProductModalOpen(false);
      }}
    />
    </article>
  );
}