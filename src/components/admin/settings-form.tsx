"use client";

import { useActionState } from "react";
import type { StoreSettings } from "@/lib/settings";
import { updateSettings, type SettingsState } from "@/app/admin/ajustes/actions";
import { ThemeStudio } from "./theme-studio";
import { BrandImageField } from "./brand-image-field";
import { LandingMediaField } from "./landing-media-field";

const initialState: SettingsState = { error: null, saved: false };

export function SettingsForm({ settings }: { settings: StoreSettings }) {
  const [state, formAction, pending] = useActionState(
    updateSettings,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-5">
      <section className="rounded-2xl border border-border bg-surface p-4">
        <h2 className="text-sm font-semibold text-foreground">
          Contacto y pago
        </h2>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="text-sm text-foreground">
            WhatsApp
            <input
              name="whatsapp"
              defaultValue={settings.whatsapp}
              className="field mt-1"
            />
          </label>
          <label className="text-sm text-foreground">
            Tiempo de reserva (min)
            <input
              name="ttl"
              type="number"
              min={5}
              max={10080}
              defaultValue={settings.ttlMinutes}
              className="field mt-1"
            />
          </label>
          <label className="text-sm text-foreground sm:col-span-2">
            Instrucciones de pago
            <textarea
              name="paymentInstructions"
              defaultValue={settings.paymentInstructions}
              rows={3}
              className="field mt-1"
            />
          </label>
          <BrandImageField
            label="Logo de la tienda"
            name="logoUrl"
            kind="logo"
            initialUrl={settings.logoUrl}
          />
          <BrandImageField
            label="QR para pagos"
            name="qrUrl"
            kind="qr"
            initialUrl={settings.qrUrl}
          />
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-4">
        <h2 className="text-sm font-semibold text-foreground">
          Anuncio superior (franja)
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          Mensaje que se desliza en la parte superior de la tienda. Separa los
          mensajes con el símbolo «·» para mostrar varios.
        </p>
        <div className="mt-3 space-y-3">
          <label className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background/60 px-3.5 py-3">
            <span className="text-sm text-foreground">
              Mostrar franja de anuncios
              <span className="mt-0.5 block text-xs text-muted">
                Se oculta al deslizar hacia abajo y reaparece al volver arriba.
              </span>
            </span>
            <input
              type="checkbox"
              name="tickerEnabled"
              defaultChecked={settings.tickerEnabled}
              className="h-5 w-5 shrink-0 accent-primary"
            />
          </label>
          <label className="block text-sm text-foreground">
            Texto del anuncio
            <textarea
              name="tickerText"
              defaultValue={settings.tickerText}
              rows={3}
              className="field mt-1"
            />
          </label>
        </div>
      </section>

        <section className="rounded-2xl border border-border bg-surface p-4">
          <h2 className="text-sm font-semibold text-foreground">
            Medios de la portada
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Fotos y videos que se ven en la página de inicio. Si dejas uno
            vacío, se sigue mostrando el medio actual de respaldo.
          </p>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <LandingMediaField
              label="Hero · imagen principal"
              hint="1920 × 1080 px · horizontal · fondo del inicio"
              name="landing_heroImage"
              storageKey="heroImage"
              initialUrl={settings.landingMedia.heroImage}
            />
            <LandingMediaField
              label="Fusión de video · video vertical 9:16"
              hint="Video principal. Se divide en dos mitades que se separan y se unen al desplazar."
              name="landing_video1"
              storageKey="video1"
              initialUrl={settings.landingMedia.video1}
              acceptVideo
            />
            <LandingMediaField
              label="Fusión de video · póster del 9:16"
              hint="Imagen o video del primer frame. Fondo mientras carga el video principal."
              name="landing_video1Poster"
              storageKey="video1Poster"
              initialUrl={settings.landingMedia.video1Poster}
              acceptVideo
            />
            <LandingMediaField
              label="Fusión de video · video final (opcional)"
              hint="Si lo cargas, tapa las mitades unidas al final del scroll. Si lo dejas vacío, se ve el video vertical completo."
              name="landing_video3"
              storageKey="video3"
              initialUrl={settings.landingMedia.video3}
              acceptVideo
            />
            <LandingMediaField
              label="El favorito de la semana · imagen o video"
              hint="1200 × 1500 px · vertical · bloque destacado"
              name="landing_mediaFeature"
              storageKey="mediaFeature"
              initialUrl={settings.landingMedia.mediaFeature}
              acceptVideo
            />
            <LandingMediaField
              label="Hecho para ti · imagen"
              hint="1080 × 1350 px · vertical 4:5 · bloque de encargo"
              name="landing_textMediaImage"
              storageKey="textMediaImage"
              initialUrl={settings.landingMedia.textMediaImage}
            />
            <LandingMediaField
              label="Banner final · imagen de cierre"
              hint="1920 × 900 px · horizontal · “Tu próximo favorito”"
              name="landing_closingBanner"
              storageKey="closingBanner"
              initialUrl={settings.landingMedia.closingBanner}
            />
          </div>
        </section>

      <ThemeStudio
        initialTheme={settings.theme}
        pending={pending}
        error={state.error}
        saved={state.saved}
      />
    </form>
  );
}
