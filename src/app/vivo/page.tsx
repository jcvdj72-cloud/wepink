import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import QRCode from "qrcode";
import { createPublicClient } from "@/lib/supabase/public";
import { getStoreSettings, themeStyle } from "@/lib/settings";
import type { Product } from "@/lib/products";
import { LiveShowcase } from "@/components/store/live-showcase";

export const instant = false;

export const metadata: Metadata = {
  title: "Catálogo en vivo",
  description:
    "Mira nuestros productos en pantalla grande y escanea para abrir el catálogo.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FFF8FA",
};

async function resolveCatalogUrl(): Promise<string> {
  try {
    const requestHeaders = await headers();
    const host =
      requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
    const proto = requestHeaders.get("x-forwarded-proto") ?? "https";
    if (host) {
      return new URL("/catalogo", `${proto}://${host}`).toString();
    }
  } catch {
    // Si no hay cabeceras disponibles, se usa la ruta relativa.
  }
  return "/catalogo";
}

export default async function VivoPage() {
  const settings = await getStoreSettings();

  let products: Product[] = [];
  try {
    const supabase = createPublicClient();
    const { data } = await supabase
      .from("products")
      .select("*")
      .eq("is_active", true)
      .order("sort_order")
      .order("name");
    products = data ?? [];
  } catch {
    // Sin conexión: la exhibición muestra el respaldo con la marca y el QR.
  }

  const catalogUrl = await resolveCatalogUrl();

  let qrDataUrl: string | null = null;
  try {
    qrDataUrl = await QRCode.toDataURL(catalogUrl, {
      margin: 1,
      width: 360,
      errorCorrectionLevel: "M",
      color: {
        dark: settings.theme.text,
        light: "#FFFFFF",
      },
    });
  } catch {
    qrDataUrl = null;
  }

  return (
    <div
      style={themeStyle(settings.theme)}
      className="min-h-dvh bg-background text-foreground"
    >
      <LiveShowcase
        products={products}
        settings={settings}
        qrDataUrl={qrDataUrl}
        catalogUrl={catalogUrl}
      />
    </div>
  );
}