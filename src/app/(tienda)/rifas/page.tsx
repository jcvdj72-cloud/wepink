import type { Metadata } from "next";
import { connection } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";
import { getStoreSettings } from "@/lib/settings";
import { RaffleReservation } from "@/components/store/raffle-reservation";
import { PublicCelebration } from "@/components/store/public-celebration";
import type { BoardRaffle } from "@/components/store/raffle-board";
import { readableText } from "@/lib/color";
import { formatBs } from "@/lib/format";

export const metadata: Metadata = {
  title: "Rifas",
};

export const instant = false;

export default async function RifasPage() {
  await connection();

  const supabase = createPublicClient();
  const settings = await getStoreSettings();

  const { data } = await supabase
    .from("public_raffle_board")
    .select("*")
    .order("draw_at", { ascending: true });

  const raffles = (data ?? []) as unknown as BoardRaffle[];

  const now = new Date().getTime();
  const fortyEightHours = 48 * 60 * 60 * 1000;

  function effectiveDrawnAt(raffle: BoardRaffle): number | null {
    const raw = raffle.drawn_at ?? raffle.created_at ?? raffle.updated_at;
    if (!raw) return null;
    const parsed = Date.parse(raw);
    return Number.isNaN(parsed) ? null : parsed;
  }

  const recentFinished = raffles
    .filter((raffle) => {
      if (raffle.status !== "finished") return false;
      if ((raffle.winning_numbers?.length ?? 0) === 0) return false;
      const drawn = effectiveDrawnAt(raffle);
      if (drawn === null) return false;
      return now - drawn <= fortyEightHours;
    })
    .sort(
      (a, b) => (effectiveDrawnAt(a) ?? 0) - (effectiveDrawnAt(b) ?? 0),
    );

  const recentIds = new Set(recentFinished.map((raffle) => raffle.id));
  const visibleRaffles = raffles.filter(
    (raffle) => raffle.status !== "finished" || recentIds.has(raffle.id),
  );

  return (
    <div className="space-y-6">
      <PublicCelebration raffles={recentFinished} />
      <section>
        <p className="text-[11px] uppercase tracking-[0.28em] text-muted">
          Sorteos
        </p>
        <h1 className="mt-1 font-display text-3xl text-foreground">Rifas</h1>
        <p className="mt-2 text-sm text-muted">
          Elige tus números y envía tu comprobante, o resérvalos por WhatsApp.
        </p>
      </section>

      {visibleRaffles.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border bg-surface/70 px-5 py-10 text-center text-sm text-muted">
          Por ahora no hay rifas disponibles.
        </p>
      ) : (
        <div className="space-y-4">
          {visibleRaffles.map((raffle) => (
            <article
              key={raffle.id}
              className="overflow-hidden rounded-2xl border border-border bg-surface shadow-soft"
            >
              <div
                className="p-4"
                style={{ backgroundColor: raffle.card_bg || "#FFFFFF" }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2
                      className="truncate font-display text-xl"
                      style={{ color: readableText(raffle.card_bg) }}
                    >
                      {raffle.title}
                    </h2>
                    {raffle.description ? (
                      <p
                        className="text-sm"
                        style={{ color: readableText(raffle.card_bg) }}
                      >
                        {raffle.description}
                      </p>
                    ) : null}
                  </div>
                  <span
                    className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold text-white"
                    style={{ backgroundColor: raffle.accent || "#D4AF37" }}
                  >
                    Rifa
                  </span>
                </div>
                <p
                  className="mt-1 text-xs font-medium"
                  style={{ color: readableText(raffle.card_bg) }}
                >
                  {formatBs(raffle.price_per_number)} por número · Total{" "}
                  {formatBs(raffle.price_per_number * raffle.total_numbers)}
                </p>
              </div>

              <div className="p-4">
                <RaffleReservation raffle={raffle} settings={settings} />
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}