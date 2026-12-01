import { createClient } from "@/lib/supabase/server";

const OFFSET_MS = -4 * 60 * 60 * 1000; // Bolivia (UTC-4, sin horario de verano)

function startOfDayUtc(now = new Date()): Date {
  const shifted = new Date(now.getTime() + OFFSET_MS);
  const y = shifted.getUTCFullYear();
  const m = shifted.getUTCMonth();
  const d = shifted.getUTCDate();
  return new Date(Date.UTC(y, m, d) - OFFSET_MS);
}

function startOfMonthUtc(now = new Date()): Date {
  const shifted = new Date(now.getTime() + OFFSET_MS);
  const y = shifted.getUTCFullYear();
  const m = shifted.getUTCMonth();
  return new Date(Date.UTC(y, m, 1) - OFFSET_MS);
}

export type Earnings = {
  income: number;
  today: number;
  month: number;
  products: number;
  raffles: number;
  purchases: number;
  expenses: number;
  balance: number;
  productsToday: number;
  productsMonth: number;
  rafflesToday: number;
  rafflesMonth: number;
  purchasesToday: number;
  purchasesMonth: number;
  expensesToday: number;
  expensesMonth: number;
  perRaffle: { id: string; title: string; total: number }[];
};

export async function getEarnings(): Promise<Earnings> {
  const supabase = await createClient();
  const dayStart = startOfDayUtc();
  const monthStart = startOfMonthUtc();

  const { data: reservations } = await supabase
    .from("reservations")
    .select("total,origin,created_at,confirmed_at,delivered_at")
    .in("status", ["confirmed", "delivered"])
    .neq("origin", "raffle");

  let products = 0;
  let productsToday = 0;
  let productsMonth = 0;
  for (const r of reservations ?? []) {
    const total = Number(r.total) || 0;
    products += total;
    const when = new Date(r.delivered_at ?? r.confirmed_at ?? r.created_at);
    if (when >= dayStart) productsToday += total;
    if (when >= monthStart) productsMonth += total;
  }

  // Rifas: dos fuentes que NO se solapan.
  //  1) Reservas de rifa confirmadas/entregadas: usan el unit_price congelado
  //     al reservar (reservation_items), así el precio no cambia si Maria
  //     edita la rifa después.
  //  2) Números marcados "paid" directamente desde el panel (venta directa
  //     sin reserva): no tienen reservation_id, así que se valoran al
  //     price_per_number actual del raffle.
  // Los números con reserva se excluyen del grupo 2 para no duplicar.
  const { data: raffles } = await supabase
    .from("raffles")
    .select("id,title,price_per_number");
  const priceMap = new Map<string, number>(
    (raffles ?? []).map((r) => [r.id, Number(r.price_per_number) || 0]),
  );

  // Grupo 1: reservas de rifa confirmadas/entregadas (precio congelado).
  const { data: raffleReservations } = await supabase
    .from("reservations")
    .select("id,confirmed_at,delivered_at,created_at")
    .eq("origin", "raffle")
    .in("status", ["confirmed", "delivered"]);

  const confirmedReservationIds = (raffleReservations ?? []).map(
    (r) => r.id,
  );
  const reservationWhen = new Map<string, Date>(
    (raffleReservations ?? []).map((r) => [
      r.id,
      new Date(r.delivered_at ?? r.confirmed_at ?? r.created_at),
    ]),
  );

  let rafflesTotal = 0;
  let rafflesToday = 0;
  let rafflesMonth = 0;
  const perMap = new Map<string, number>();
  const reservedNumberIds = new Set<string>();

  if (confirmedReservationIds.length > 0) {
    const { data: raffleItems } = await supabase
      .from("reservation_items")
      .select("unit_price,raffle_number_id,reservation_id")
      .in("reservation_id", confirmedReservationIds)
      .eq("kind", "raffle_number");

    // Mapear cada número reservado a su raffle_id para perRaffle.
    const itemNumberIds = (raffleItems ?? [])
      .map((it) => it.raffle_number_id)
      .filter((id): id is string => Boolean(id));
    let numToRaffle = new Map<string, string>();
    if (itemNumberIds.length > 0) {
      const { data: reservedNumbers } = await supabase
        .from("raffle_numbers")
        .select("id,raffle_id")
        .in("id", itemNumberIds);
      numToRaffle = new Map<string, string>(
        (reservedNumbers ?? []).map((rn) => [rn.id, rn.raffle_id]),
      );
    }

    for (const item of raffleItems ?? []) {
      const unitPrice = Number(item.unit_price) || 0;
      rafflesTotal += unitPrice;
      if (item.raffle_number_id) {
        reservedNumberIds.add(item.raffle_number_id);
        const raffleId = numToRaffle.get(item.raffle_number_id);
        if (raffleId) {
          perMap.set(raffleId, (perMap.get(raffleId) ?? 0) + unitPrice);
        }
      }
      const when = reservationWhen.get(item.reservation_id);
      if (when && when >= dayStart) rafflesToday += unitPrice;
      if (when && when >= monthStart) rafflesMonth += unitPrice;
    }
  }

  // Grupo 2: números "paid" sin reserva (venta directa del panel).
  const { data: numbers } = await supabase
    .from("raffle_numbers")
    .select("id,raffle_id,paid_at")
    .eq("status", "paid");

  for (const n of numbers ?? []) {
    if (reservedNumberIds.has(n.id)) continue; // ya contado en el grupo 1
    const price = priceMap.get(n.raffle_id) ?? 0;
    rafflesTotal += price;
    perMap.set(n.raffle_id, (perMap.get(n.raffle_id) ?? 0) + price);
    const when = n.paid_at ? new Date(n.paid_at) : null;
    if (when && when >= dayStart) rafflesToday += price;
    if (when && when >= monthStart) rafflesMonth += price;
  }

  const perRaffle = (raffles ?? [])
    .map((r) => ({ id: r.id, title: r.title, total: perMap.get(r.id) ?? 0 }))
    .filter((r) => r.total > 0)
    .sort((a, b) => b.total - a.total);

  const { data: purchases } = await supabase
    .from("purchases")
    .select("cost,created_at");

  let purchasesTotal = 0;
  let purchasesToday = 0;
  let purchasesMonth = 0;
  for (const p of purchases ?? []) {
    const cost = Number(p.cost) || 0;
    purchasesTotal += cost;
    const when = p.created_at ? new Date(p.created_at) : null;
    if (when && when >= dayStart) purchasesToday += cost;
    if (when && when >= monthStart) purchasesMonth += cost;
  }

  const { data: expenses } = await supabase
    .from("expenses")
    .select("amount,created_at");

  let expensesTotal = 0;
  let expensesToday = 0;
  let expensesMonth = 0;
  for (const e of expenses ?? []) {
    const amount = Number(e.amount) || 0;
    expensesTotal += amount;
    const when = e.created_at ? new Date(e.created_at) : null;
    if (when && when >= dayStart) expensesToday += amount;
    if (when && when >= monthStart) expensesMonth += amount;
  }

  const income = products + rafflesTotal;

  return {
    income,
    today: productsToday + rafflesToday,
    month: productsMonth + rafflesMonth,
    products,
    raffles: rafflesTotal,
    purchases: purchasesTotal,
    expenses: expensesTotal,
    balance: income - purchasesTotal - expensesTotal,
    productsToday,
    productsMonth,
    rafflesToday,
    rafflesMonth,
    purchasesToday,
    purchasesMonth,
    expensesToday,
    expensesMonth,
    perRaffle,
  };
}
