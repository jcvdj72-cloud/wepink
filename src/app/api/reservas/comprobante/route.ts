import { NextResponse } from "next/server";
import { ReservationError, uploadProofAndRegister } from "@/lib/reservations";

export async function POST(request: Request) {
  let form: FormData;

  try {
    form = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "No pudimos leer el comprobante." },
      { status: 400 },
    );
  }

  const reservationId = form.get("reservationId");
  const file = form.get("file");

  if (typeof reservationId !== "string") {
    return NextResponse.json(
      { error: "Falta la reserva." },
      { status: 400 },
    );
  }
  if (typeof file !== "object" || file === null || !("arrayBuffer" in file)) {
    return NextResponse.json(
      { error: "Falta la imagen del comprobante." },
      { status: 400 },
    );
  }

  try {
    await uploadProofAndRegister(reservationId, file as File);
    return NextResponse.json({ ok: true });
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