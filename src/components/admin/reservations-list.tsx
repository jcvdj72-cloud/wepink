"use client";

import { useState, useTransition } from "react";
import {
  CheckCircle2,
  Truck,
  XCircle,
  Loader2,
  ImageIcon,
  Phone,
} from "lucide-react";
import type { ReservationRow } from "@/app/admin/reservas/page";
import {
  confirmReservation,
  deliverReservation,
  cancelReservation,
  getProofSignedUrl,
} from "@/app/admin/actions";
import { formatBs } from "@/lib/format";
import { ProofViewer } from "./proof-viewer";

const STATUS_META: Record<string, { label: string; badge: string }> = {
  new: {
    label: "Nueva",
    badge: "border-primary/20 bg-primary/10 text-primary",
  },
  pending_payment: {
    label: "Pago pendiente",
    badge: "border-border bg-border/40 text-foreground/80",
  },
  proof_sent: {
    label: "Comprobante enviado",
    badge: "border-primary/25 bg-primary/15 text-primary",
  },
  confirmed: {
    label: "Confirmada",
    badge: "border-primary bg-primary text-white",
  },
  delivered: {
    label: "Entregada",
    badge: "border-foreground bg-foreground text-white",
  },
  cancelled: {
    label: "Cancelada",
    badge: "border-rose/50 bg-rose/40 text-foreground",
  },
};

export function ReservationsList({
  reservations,
}: {
  reservations: ReservationRow[];
}) {
  if (reservations.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-border bg-surface/70 px-5 py-10 text-center text-sm text-muted">
        Todavía no hay reservas.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {reservations.map((reservation) => (
        <ReservationCard key={reservation.id} reservation={reservation} />
      ))}
    </div>
  );
}

function ReservationCard({
  reservation,
}: {
  reservation: ReservationRow;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [proofUrl, setProofUrl] = useState<string | null>(null);
  const proof = reservation.payment_proofs[0];

  function run(action: () => Promise<{ ok: boolean; error?: string }>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) setError(result.error ?? "No se pudo completar.");
    });
  }

  function verComprobante() {
    if (!proof) return;
    setError(null);
    startTransition(async () => {
      const url = await getProofSignedUrl(proof.storage_path);
      if (!url) {
        setError("No se pudo abrir el comprobante.");
        return;
      }
      setProofUrl(url);
    });
  }

  const canConfirm = reservation.status === "proof_sent";
  const canDeliver = reservation.status === "confirmed";
  const canCancel = !["delivered", "cancelled"].includes(reservation.status);
  const meta = STATUS_META[reservation.status] ?? {
    label: reservation.status,
    badge: "border-border bg-border/40 text-foreground/80",
  };
  const hasActions = Boolean(proof) || canConfirm || canDeliver || canCancel;

  return (
    <article className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm transition hover:shadow-md">
      <div className="flex items-start justify-between gap-3 p-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-semibold tracking-tight text-foreground">
              {reservation.code}
            </span>
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${meta.badge}`}
            >
              {meta.label}
            </span>
          </div>
          <p className="mt-1.5 truncate text-sm font-medium text-foreground">
            {reservation.customer_name}
          </p>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-muted">
            <Phone className="h-3 w-3" aria-hidden />
            {reservation.customer_phone}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[10px] uppercase tracking-[0.16em] text-muted">
            Total
          </p>
          <p className="font-display text-xl font-semibold leading-tight text-primary">
            {formatBs(reservation.total)}
          </p>
        </div>
      </div>

      <ul className="space-y-1 border-y border-border/70 bg-background/40 px-4 py-3 text-xs text-muted">
        {reservation.reservation_items.map((item) => (
          <li key={item.id} className="flex justify-between gap-3">
            <span className="min-w-0 truncate">
              {item.quantity}× {item.description}
            </span>
            <span className="shrink-0 tabular-nums">
              {formatBs(item.unit_price)}
            </span>
          </li>
        ))}
      </ul>

      {hasActions ? (
        <div className="flex flex-col gap-2 p-4 pt-3 sm:flex-row sm:flex-wrap">
          {proof ? (
            <button
              type="button"
              onClick={verComprobante}
              disabled={pending}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-border bg-background px-4 text-sm font-medium text-foreground transition active:scale-95 disabled:opacity-60 sm:w-auto"
            >
              <ImageIcon className="h-4 w-4 text-primary" aria-hidden />
              Ver comprobante
            </button>
          ) : null}

          {canConfirm ? (
            <button
              type="button"
              onClick={() => run(() => confirmReservation(reservation.id))}
              disabled={pending}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white shadow-sm transition active:scale-95 disabled:opacity-60 sm:w-auto"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden />
              Confirmar pago
            </button>
          ) : null}

          {canDeliver ? (
            <button
              type="button"
              onClick={() => run(() => deliverReservation(reservation.id))}
              disabled={pending}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-foreground px-4 text-sm font-semibold text-white transition active:scale-95 disabled:opacity-60 sm:w-auto"
            >
              <Truck className="h-4 w-4" aria-hidden />
              Entregada
            </button>
          ) : null}

          {canCancel ? (
            <button
              type="button"
              onClick={() =>
                run(() =>
                  cancelReservation(reservation.id, "Cancelada por la tienda"),
                )
              }
              disabled={pending}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-border bg-background px-4 text-sm font-semibold text-foreground transition active:scale-95 disabled:opacity-60 sm:w-auto"
            >
              <XCircle className="h-4 w-4 text-muted" aria-hidden />
              Cancelar
            </button>
          ) : null}
        </div>
      ) : null}

      {error ? (
        <p
          role="alert"
          className="mx-4 mb-3 rounded-xl border border-primary/20 bg-rose/40 px-3.5 py-2 text-xs text-foreground"
        >
          {error}
        </p>
      ) : null}
      {pending ? (
        <p className="mx-4 mb-3 flex items-center gap-1.5 text-[11px] text-muted">
          <Loader2 className="h-3 w-3 animate-spin" aria-hidden />
          Procesando…
        </p>
      ) : null}

      {proofUrl ? (
        <ProofViewer src={proofUrl} onClose={() => setProofUrl(null)} />
      ) : null}
    </article>
  );
}