import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import {
  createReservation,
  parseCreateInput,
  ReservationError,
} from "@/lib/reservations";

export async function POST(request: Request) {
  let raw: unknown;

  try {
    raw = await request.json();
  } catch {
    return NextResponse.json(
      { error: "No pudimos leer los datos de la reserva." },
      { status: 400 },
    );
  }

  try {
    const input = parseCreateInput(raw);
    const result = await createReservation(input);
    // La reserva ya está creada y confirmada en la BD; refrescamos el panel
    // para que aparezca de inmediato en /admin/reservas.
    revalidatePath("/admin/reservas");
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof ReservationError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { error: "Algo salió mal. Intenta otra vez en un momento." },
      { status: 500 },
    );
  }
}