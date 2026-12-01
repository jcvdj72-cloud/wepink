import { connection } from "next/server";
import { ExpenseForm } from "@/components/admin/expense-form";

export const instant = false;

export default async function GastosPage() {
  await connection();
  return (
    <div className="space-y-5">
      <section>
        <p className="text-[11px] uppercase tracking-[0.28em] text-muted">
          Gastos
        </p>
        <h1 className="mt-1 font-display text-3xl text-foreground">
          Registrar un gasto
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Anota lo que gastas en Bs. para saber cuánto te queda de ganancia.
        </p>
      </section>

      <ExpenseForm />
    </div>
  );
}
