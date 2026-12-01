import type { Metadata } from "next";
import { StoreFooter } from "@/components/store/store-footer";
import { StoreHeader } from "@/components/store/store-header";
import { getStoreSettings, themeStyle } from "@/lib/settings";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getStoreSettings();

  return {
    title: {
      default: settings.storeName,
      template: `%s · ${settings.storeName}`,
    },
    description: settings.tagline,
  };
}

export default async function TiendaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const settings = await getStoreSettings();

  return (
    <div
      style={themeStyle(settings.theme)}
      className="flex min-h-dvh flex-col bg-background text-foreground"
    >
      <StoreHeader
        storeName={settings.storeName}
        tagline={settings.tagline}
        logoUrl={settings.logoUrl}
        whatsapp={settings.whatsapp}
      />

      <div className="flex-1">{children}</div>

      <StoreFooter
        storeName={settings.storeName}
        tagline={settings.tagline}
        whatsapp={settings.whatsapp}
      />
    </div>
  );
}
