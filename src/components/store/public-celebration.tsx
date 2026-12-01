"use client";

import { useCallback, useState } from "react";
import type { BoardRaffle } from "@/components/store/raffle-board";
import {
  WinnerCelebration,
  type CelebrationWinner,
} from "@/components/winner-celebration";

const AUTO_MS = 3000;

function effectiveTime(raffle: BoardRaffle): number {
  const raw = raffle.drawn_at ?? raffle.created_at ?? raffle.updated_at;
  if (!raw) return 0;
  const parsed = Date.parse(raw);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function buildQueue(raffles: BoardRaffle[]): BoardRaffle[] {
  return [...raffles].sort((a, b) => effectiveTime(a) - effectiveTime(b));
}

export function PublicCelebration({ raffles }: { raffles: BoardRaffle[] }) {
  const [queue, setQueue] = useState<BoardRaffle[]>(() => buildQueue(raffles));
  const [index, setIndex] = useState(() => (raffles.length > 0 ? 0 : -1));

  const closeAll = useCallback(() => {
    setQueue([]);
    setIndex(-1);
  }, []);

  const advance = useCallback(() => {
    if (index < 0) return;
    if (index < queue.length - 1) {
      setIndex(index + 1);
      return;
    }
    closeAll();
  }, [index, queue.length, closeAll]);

  const current = queue[index];
  if (index < 0 || !current) return null;

  const winners: CelebrationWinner[] = (current.winning_numbers ?? []).map(
    (number) => ({
      number,
      name: current.show_buyer_names
        ? current.numbers.find((n) => n.number === number)?.buyer_name ?? null
        : null,
    }),
  );

  return (
    <WinnerCelebration
      key={current.id}
      winners={winners}
      title={current.title}
      indicator={
        queue.length > 1 ? `Rifa ${index + 1} de ${queue.length}` : undefined
      }
      autoAdvanceMs={AUTO_MS}
      onAdvance={advance}
      onClose={closeAll}
    />
  );
}