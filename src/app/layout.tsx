import type { Metadata, Viewport } from "next";
import { ThemeProvider } from "@/components/theme-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "WePink",
    template: "%s · WePink",
  },
  description:
    "Belleza, cuidado personal, perfumería y bienestar. Reserva tus favoritos y participa en nuestras rifas.",
};

export const viewport: Viewport = {
  themeColor: "#FFF8FA",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" suppressHydrationWarning className="h-full antialiased">
      <body className="min-h-full">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
