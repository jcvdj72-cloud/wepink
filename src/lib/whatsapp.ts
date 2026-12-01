export function whatsappLink(phone: string, message: string): string {
  const digits = phone.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function formatWhatsapp(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("591") && digits.length === 11) {
    return `+591 ${digits.slice(3)}`;
  }
  if (digits.length === 8) {
    return `+591 ${digits}`;
  }
  return phone;
}

export function productMessage(
  storeName: string,
  productName: string,
  price: string,
  intent: "consulta" | "reserva",
): string {
  const greeting = `Hola ${storeName}, ¿cómo estás?`;
  if (intent === "reserva") {
    return `${greeting} Quiero reservar "${productName}" (${price}). ¿Me ayudas?`;
  }
  return `${greeting} Me interesa "${productName}" (${price}). ¿Está disponible?`;
}

export function generalMessage(storeName: string): string {
  return `Hola ${storeName}, quisiera saber más sobre sus productos.`;
}
