import { Wallet, CalendarDays, ShoppingBag, Ticket, TrendingUp, TrendingDown, Receipt } from "lucide-react";
import type { Earnings } from "@/lib/earnings";

function bs(value: number): string {
  return `Bs. ${new Intl.NumberFormat("es-BO", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value)}`;
}

export function EarningsCard({ earnings }: { earnings: Earnings }) {
  const balancePositive = earnings.balance >= 0;

  return (
    <section className="rounded-2xl border border-border bg-surface p-4 shadow-soft">
      <div className="flex items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/15 text-primary">
          <Wallet className="h-4.5 w-4.5" aria-hidden />
        </span>
        <div>
          <p className="text-sm font-semibold text-foreground">Mis ganancias</p>
          <p className="text-[11px] text-muted">Cobros, inversiones y gastos</p>
        </div>
      </div>

      <div className="mt-3 rounded-xl bg-primary/10 p-3">
        <p className="flex items-center gap-1 text-[11px] text-muted">
          <TrendingUp className="h-3 w-3" aria-hidden /> Balance (ganancia neta)
        </p>
        <p
          className={`text-2xl font-semibold ${
            balancePositive ? "text-foreground" : "text-red-600"
          }`}
        >
          {bs(earnings.balance)}
        </p>
      </div>

      <div className="mt-2 grid grid-cols-3 gap-2">
        <div className="rounded-xl border border-border p-3">
          <p className="flex items-center gap-1 text-[11px] text-muted">
            <TrendingUp className="h-3 w-3" aria-hidden /> Cobrado
          </p>
          <p className="text-base font-semibold text-foreground">{bs(earnings.income)}</p>
        </div>
        <div className="rounded-xl border border-border p-3">
          <p className="flex items-center gap-1 text-[11px] text-muted">
            <ShoppingBag className="h-3 w-3" aria-hidden /> Inversiones
          </p>
          <p className="text-base font-semibold text-foreground">{bs(earnings.purchases)}</p>
        </div>
        <div className="rounded-xl border border-border p-3">
          <p className="flex items-center gap-1 text-[11px] text-muted">
            <TrendingDown className="h-3 w-3" aria-hidden /> Gastos
          </p>
          <p className="text-base font-semibold text-foreground">{bs(earnings.expenses)}</p>
        </div>
      </div>

      <div className="mt-2 grid grid-cols-2 gap-2">
        <div className="rounded-xl bg-primary/10 p-3">
          <p className="flex items-center gap-1 text-[11px] text-muted">
            <CalendarDays className="h-3 w-3" aria-hidden /> Hoy
          </p>
          <p className="text-lg font-semibold text-foreground">{bs(earnings.today)}</p>
          <p className="text-[10px] text-muted">
            Inversiones {bs(earnings.purchasesToday)} · Gastos {bs(earnings.expensesToday)}
          </p>
        </div>
        <div className="rounded-xl bg-primary/10 p-3">
          <p className="flex items-center gap-1 text-[11px] text-muted">
            <CalendarDays className="h-3 w-3" aria-hidden /> Este mes
          </p>
          <p className="text-lg font-semibold text-foreground">{bs(earnings.month)}</p>
          <p className="text-[10px] text-muted">
            Inversiones {bs(earnings.purchasesMonth)} · Gastos {bs(earnings.expensesMonth)}
          </p>
        </div>
        <div className="rounded-xl border border-border p-3">
          <p className="flex items-center gap-1 text-[11px] text-muted">
            <ShoppingBag className="h-3 w-3" aria-hidden /> Productos
          </p>
          <p className="text-base font-semibold text-foreground">{bs(earnings.products)}</p>
          <p className="text-[10px] text-muted">Hoy {bs(earnings.productsToday)}</p>
        </div>
        <div className="rounded-xl border border-border p-3">
          <p className="flex items-center gap-1 text-[11px] text-muted">
            <Ticket className="h-3 w-3" aria-hidden /> Rifas
          </p>
          <p className="text-base font-semibold text-foreground">{bs(earnings.raffles)}</p>
          <p className="text-[10px] text-muted">Hoy {bs(earnings.rafflesToday)}</p>
        </div>
      </div>

      {earnings.perRaffle.length > 0 ? (
        <div className="mt-3 space-y-1 border-t border-border/70 pt-2">
          <p className="flex items-center gap-1 text-[11px] uppercase tracking-wide text-muted">
            <Receipt className="h-3 w-3" aria-hidden /> Por rifa
          </p>
          {earnings.perRaffle.map((r) => (
            <p key={r.id} className="flex justify-between text-xs text-foreground">
              <span className="truncate">{r.title}</span>
              <span className="tabular-nums">{bs(r.total)}</span>
            </p>
          ))}
        </div>
      ) : null}
    </section>
  );
}
