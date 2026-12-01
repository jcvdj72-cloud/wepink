"use client";

import { useMemo, useState } from "react";
import { MessageCircle } from "lucide-react";
import { whatsappLink } from "@/lib/whatsapp";
import { formatBs } from "@/lib/format";
import type { ReserveSettingsInfo } from "./reservation-dialog";
import { RaffleBoard, type BoardRaffle } from "./raffle-board";
import { RaffleReservationModal } from "./raffle-reservation-modal";

export function RaffleReservation({
  raffle,
  settings,
}: {
  raffle: BoardRaffle;
  settings: ReserveSettingsInfo;
}) {
  const [selected, setSelected] = useState<number[]>([]);
  const [open, setOpen] = useState(false);

  const available = useMemo(
    () => raffle.numbers.filter((n) => n.status === "available"),
    [raffle.numbers],
  );

  const total = selected.length * raffle.price_per_number;
  const winningNumbers = raffle.winning_numbers ?? [];

  if (raffle.status !== "active") {
    return (
      <div className="mt-3 space-y-3">
        <div className="rounded-2xl border-2 border-[#D4AF37] bg-[#D4AF37]/15 p-4 text-center">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted">
            Rifa finalizada
          </p>
          <p className="text-sm font-semibold text-foreground">
            {raffle.title}
          </p>
          {winningNumbers.length > 0 ? (
            <p className="mt-1 font-display text-4xl leading-none text-foreground">
              🏆 {winningNumbers.join(" · ")}
            </p>
          ) : (
            <p className="mt-1 text-sm text-muted">Gracias por participar.</p>
          )}
        </div>
        <RaffleBoard raffle={raffle} />
      </div>
    );
  }

  function toggle(n: number) {
    setSelected((prev) =>
      prev.includes(n) ? prev.filter((x) => x !== n) : [...prev, n],
    );
  }

  const waMessage = `Hola, quiero reservar ${selected.length ? `los números ${selected.join(", ")}` : "un número"} de la rifa "${raffle.title}" (Bs. ${raffle.price_per_number} c/u).`;

  return (
    <div className="mt-3 space-y-3">
      <div className="flex flex-wrap gap-3 text-[11px] font-medium text-muted">
        <span className="flex items-center gap-1">
          <span className="h-3 w-3 rounded border border-black/10" style={{ backgroundColor: raffle.available_color || "#FFFFFF" }} />
          Disponible
        </span>
        <span className="flex items-center gap-1">
          <span className="h-3 w-3 rounded border border-black/10" style={{ backgroundColor: raffle.accent || "#D4AF37" }} />
          Seleccionado
        </span>
        <span className="flex items-center gap-1">
          <span className="h-3 w-3 rounded border border-black/10" style={{ backgroundColor: raffle.reserved_color || "#F3E3B3" }} />
          Ocupado
        </span>
        <span className="flex items-center gap-1">
          <span className="h-3 w-3 rounded border border-black/10" style={{ backgroundColor: raffle.paid_color || "#1F7A45" }} />
          Pagado
        </span>
      </div>

      <RaffleBoard raffle={raffle} selected={selected} onNumberClick={toggle} />

      <p className="text-xs text-muted">
        {selected.length} seleccionados · {formatBs(raffle.price_per_number)} c/u
        · Total {formatBs(total)} · {available.length} disponibles
      </p>

      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={() => setOpen(true)}
          disabled={selected.length === 0 || available.length === 0}
          className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#D4AF37] text-sm font-semibold text-white disabled:opacity-60"
        >
          Reservar
        </button>
        <a
          href={whatsappLink(settings.whatsapp, waMessage)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#25D366] px-4 text-sm font-semibold text-white"
        >
          <MessageCircle className="h-4 w-4" aria-hidden />
          WhatsApp
        </a>
      </div>

      {open ? (
        <RaffleReservationModal
          raffleId={raffle.id}
          title={raffle.title}
          price={raffle.price_per_number}
          numbers={selected}
          settings={settings}
          accent={raffle.accent || "#D4AF37"}
          onClose={() => {
            setOpen(false);
            setSelected([]);
          }}
        />
      ) : null}
    </div>
  );
}