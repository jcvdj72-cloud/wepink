import { randomUUID } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/types/database.types";

export type ReservationResult = {
  reservationId: string;
  code: string;
  total: number;
  expiresAt: string;
};

export type CreateReservationInput = {
  name: string;
  phone: string;
  notes?: string | null;
  productId: string;
};

const MAX_PROOF_BYTES = 10 * 1024 * 1024;

const PROOF_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

export class ReservationError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "ReservationError";
    this.status = status;
  }
}

function cleanText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  );
}

/**
 * Traduce los errores de la RPC atómica a mensajes claros para la clienta.
 * 409 = conflicto de stock/disponibilidad (alguien reservó al mismo tiempo).
 */
function mapReservationError(message: string): ReservationError {
  const normalized = message.toLowerCase();

  if (normalized.includes("agotado")) {
    return new ReservationError(
      "Este producto se agotó. Ya no hay stock disponible.",
      409,
    );
  }
  if (normalized.includes("solo quedan")) {
    return new ReservationError(message, 409);
  }
  if (normalized.includes("ya no está disponible")) {
    return new ReservationError("Este producto ya no está disponible.", 409);
  }
  if (normalized.includes("código de la reserva")) {
    return new ReservationError(
      "No pudimos generar el código de tu reserva. Intenta otra vez.",
      500,
    );
  }

  return new ReservationError(message, 400);
}

export function parseCreateInput(raw: unknown): CreateReservationInput {
  if (!raw || typeof raw !== "object") {
    throw new ReservationError("No pudimos leer los datos de la reserva.");
  }

  const body = raw as Record<string, unknown>;
  const name = cleanText(body.name);
  const phone = cleanText(body.phone);
  const notes = cleanText(body.notes);
  const productId = cleanText(body.productId);

  if (name.length < 2) {
    throw new ReservationError("Escribe tu nombre para la reserva.");
  }
  if (digitsOnly(phone).length < 7) {
    throw new ReservationError("Escribe un número de WhatsApp válido.");
  }
  if (!isUuid(productId)) {
    throw new ReservationError("El producto no es válido.");
  }

  return {
    name,
    phone,
    notes: notes ? notes : null,
    productId,
  };
}

export async function createReservation(
  input: CreateReservationInput,
): Promise<ReservationResult> {
  const supabase = createAdminClient();

  const items: Json[] = [{ product_id: input.productId, quantity: 1 }];

  const { data, error } = await supabase.rpc("create_reservation", {
    p_customer_name: input.name,
    p_customer_phone: input.phone,
    p_items: items,
    p_origin: "catalog",
    p_notes: input.notes ?? null,
  });

  if (error) {
    throw mapReservationError(error.message);
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row || typeof row !== "object") {
    throw new ReservationError(
      "No pudimos crear la reserva. Intenta otra vez.",
      500,
    );
  }

  const result = row as {
    out_reservation_id: string;
    out_code: string;
    out_total: number | string;
    out_expires_at: string;
  };

  return {
    reservationId: result.out_reservation_id,
    code: result.out_code,
    total: Number(result.out_total ?? 0),
    expiresAt: result.out_expires_at,
  };
}

export async function uploadProofAndRegister(
  reservationId: string,
  file: File,
): Promise<void> {
  if (!isUuid(reservationId)) {
    throw new ReservationError("La reserva no es válida.");
  }
  if (!file || typeof file.arrayBuffer !== "function") {
    throw new ReservationError("Falta la imagen del comprobante.");
  }
  if (file.size <= 0) {
    throw new ReservationError("El comprobante está vacío.");
  }
  if (file.size > MAX_PROOF_BYTES) {
    throw new ReservationError(
      "El comprobante es muy grande. Usa uno de hasta 10 MB.",
    );
  }

  const extension = PROOF_MIME[file.type];
  if (!extension) {
    throw new ReservationError(
      "Formato no permitido. Sube una imagen JPG, PNG, WEBP o un PDF.",
    );
  }

  const supabase = createAdminClient();
  const path = `reservas/${reservationId}/${randomUUID()}.${extension}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error: uploadError } = await supabase.storage
    .from("comprobantes")
    .upload(path, buffer, { contentType: file.type, upsert: false });

  if (uploadError) {
    throw new ReservationError(
      "No pudimos subir el comprobante. Intenta otra vez.",
      500,
    );
  }

  const { error } = await supabase.rpc("register_payment_proof", {
    p_reservation_id: reservationId,
    p_storage_path: path,
  });

  if (error) {
    throw new ReservationError(error.message, 400);
  }
}