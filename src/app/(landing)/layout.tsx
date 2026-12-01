import type { Metadata } from "next";
import { Cormorant_Garamond, Jost } from "next/font/google";
import { LandingFooter } from "@/components/landing/landing-footer";
import { LandingHeader } from "@/components/landing/landing-header";
import { LenteCristalDefs } from "@/components/ui/lente-cristal";
import { getStoreSettings, themeStyle } from "@/lib/settings";
import { matchPreset, matchLuxuryPreset, matchChicPreset } from "@/lib/theme-presets";
import "./landing.css";

export const instant = false;

const editorial = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-editorial",
  display: "swap",
});

const geometric = Jost({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-ui",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getStoreSettings();

  return {
    title: {
      default: `${settings.storeName} · ${settings.tagline}`,
      template: `%s · ${settings.storeName}`,
    },
    description: settings.tagline,
  };
}

export default async function LandingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const settings = await getStoreSettings();
  const collection = matchPreset(settings.theme) ? "boutique" : matchLuxuryPreset(settings.theme) ? "luxury" : matchChicPreset(settings.theme) ? "chic" : "custom";

  return (
    <div
      style={themeStyle(settings.theme)}
      data-collection={collection}
      className={`landing ${editorial.variable} ${geometric.variable} flex min-h-dvh flex-col bg-background text-foreground`}
    >
      <LenteCristalDefs />
      <LandingHeader
        storeName={settings.storeName}
        logoUrl={settings.logoUrl}
        whatsapp={settings.whatsapp}
        tickerText={settings.tickerText}
        tickerEnabled={settings.tickerEnabled}
      />

      <main className="flex-1">{children}</main>

      <LandingFooter
        storeName={settings.storeName}
        tagline={settings.tagline}
        whatsapp={settings.whatsapp}
        instagram={settings.instagram}
      />
    </div>
  );
}
