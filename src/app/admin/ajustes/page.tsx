import { connection } from "next/server";
import { getStoreSettings } from "@/lib/settings";
import { SettingsForm } from "@/components/admin/settings-form";

export const instant = false;

export default async function AdminAjustesPage() {
  await connection();
  const settings = await getStoreSettings();

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[11px] uppercase tracking-[0.28em] text-muted">
          Configuración
        </p>
        <h1 className="mt-1 font-display text-3xl text-foreground">Ajustes</h1>
        <p className="mt-1.5 text-sm text-muted">
          Personaliza la tienda: contacto, pago, tema y tiempo de reserva.
        </p>
      </div>
      <SettingsForm settings={settings} />
    </div>
  );
}