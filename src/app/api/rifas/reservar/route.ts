import { NextResponse } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";

export async function POST(request: Request) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "No pudimos leer los datos." }, { status: 400 });
  }

  const body = (raw ?? {}) as Record<string, unknown>;
  const raffleId = String(body.raffleId ?? "").trim();
  const name = String(body.name ?? "").trim();
  const phone = String(body.phone ?? "").trim();
  const numbers = Array.isArray(body.numbers)
    ? body.numbers.map((n) => Number(n)).filter((n) => Number.isInteger(n))
    : [];

  if (!/^[0-9a-f-]{36}$/i.test(raffleId)) {
    return NextResponse.json({ error: "La rifa no es válida." }, { status: 400 });
  }
  if (name.length < 2) {
    return NextResponse.json({ error: "Escribe tu nombre." }, { status: 400 });
  }
  if (phone.replace(/\D/g, "").length < 7) {
    return NextResponse.json({ error: "Escribe un WhatsApp válido." }, { status: 400 });
  }
  if (numbers.length === 0) {
    return NextResponse.json({ error: "Elige al menos un número." }, { status: 400 });
  }

  const supabase = createPublicClient();
  const { data, error } = await supabase.rpc("reserve_raffle_numbers", {
    p_raffle_id: raffleId,
    p_numbers: numbers,
    p_customer_name: name,
    p_customer_phone: phone,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row || typeof row !== "object") {
    return NextResponse.json(
      { error: "No pudimos crear la reserva. Intenta otra vez." },
      { status: 500 },
    );
  }

  return NextResponse.json(
    {
      reservationId: row.out_reservation_id,
      code: row.out_code,
      total: Number(row.out_total ?? 0),
      expiresAt: row.out_expires_at,
    },
    { status: 201 },
  );
}