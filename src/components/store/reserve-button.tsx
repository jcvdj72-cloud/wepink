"use client";

import { useState } from "react";
import { MessageCircle } from "lucide-react";
import {
  ReservationDialog,
  type ReserveProductInfo,
  type ReserveSettingsInfo,
} from "./reservation-dialog";

type Props = {
  product: ReserveProductInfo;
  settings: ReserveSettingsInfo;
};

export function ReserveButton({ product, settings }: Props) {
  const [open, setOpen] = useState(false);
  const madeToOrder = product.availability === "made_to_order";
  const label = madeToOrder ? "Reservar por encargo" : "Reservar";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-12 w-full touch-manipulation items-center justify-center gap-2 rounded-xl bg-[var(--btn-primary-bg)] px-5 text-base font-semibold text-[var(--btn-primary-fg)] shadow-[0_12px_24px_-8px_var(--primary)] transition hover:opacity-95 active:scale-[0.99]"
      >
        <MessageCircle className="h-4.5 w-4.5" aria-hidden />
        {label}
      </button>

      {open ? (
        <ReservationDialog
          product={product}
          settings={settings}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}