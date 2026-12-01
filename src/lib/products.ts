import type { Database, ProductAvailability } from "@/types/database.types";

export type Product = Database["public"]["Tables"]["products"]["Row"];
export type Category = Database["public"]["Tables"]["categories"]["Row"];

export const AVAILABILITY_LABEL: Record<ProductAvailability, string> = {
  available: "Disponible",
  sold_out: "Agotado",
  made_to_order: "Por encargo",
};

export function isSoldOut(product: Product): boolean {
  if (product.availability === "made_to_order") return false;
  return product.availability === "sold_out" || product.stock <= 0;
}

export function productBadge(product: Product): string | null {
  if (product.availability === "made_to_order") return "Por encargo";
  if (isSoldOut(product)) return "Agotado";
  if (product.stock > 0 && product.stock <= 3) return `Quedan ${product.stock}`;
  return null;
}
