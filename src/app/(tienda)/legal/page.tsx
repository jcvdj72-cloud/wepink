import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, MessageCircle } from "lucide-react";
import { getStoreSettings } from "@/lib/settings";
import { generalMessage, whatsappLink } from "@/lib/whatsapp";

export const instant = false;

export const metadata: Metadata = {
  title: "Información",
  description:
    "Privacidad, términos y cambios de WePink. Precios en Bs. y atención por WhatsApp.",
};

export default async function LegalPage() {
  const settings = await getStoreSettings();
  const whatsappUrl = whatsappLink(
    settings.whatsapp,
    generalMessage(settings.storeName),
  );

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-10 pt-7">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
        Volver al inicio
      </Link>

      <header className="mt-4">
        <p className="text-[10px] uppercase tracking-[0.24em] text-muted">
          {settings.storeName}
        </p>
        <h1 className="mt-1 font-display text-3xl text-foreground">
          Información
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">
          Todo claro, en español y sin letra pequeña. Somos tu boutique de
          belleza, cuidado personal y aromas. Los precios están en{" "}
          <strong className="font-semibold text-foreground">Bs.</strong> y los
          horarios se manejan en la zona de Bolivia.
        </p>
      </header>

      <div className="mt-7 space-y-7">
        <section id="privacidad" className="scroll-mt-24">
          <h2 className="font-display text-2xl text-foreground">Privacidad</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Usamos tus datos solo para gestionar tu reserva: tu nombre, tu
            teléfono y la foto del comprobante de pago. No compartimos esa
            información con terceros y no la usamos para publicidad.
          </p>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Los comprobantes se guardan en un espacio privado y solo los ve la
            administradora de la tienda. Si quieres que borremos tus datos,
            escríbenos por WhatsApp.
          </p>
        </section>

        <section id="terminos" className="scroll-mt-24">
          <h2 className="font-display text-2xl text-foreground">Términos</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Los precios se muestran en bolivianos (Bs.) y pueden cambiar sin
            aviso. Una reserva queda confirmada cuando se verifica el pago por
            QR. Las reservas sin pago expiran automáticamente para liberar el
            producto.
          </p>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Los productos por encargo se preparan a pedido y el tiempo de
            entrega se coordina por WhatsApp antes de confirmar.
          </p>
        </section>

        <section id="cambios" className="scroll-mt-24">
          <h2 className="font-display text-2xl text-foreground">
            Cambios y devoluciones
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Si tu producto llegó con algún problema, escríbenos el mismo día con
            una foto. Revisamos cada caso y buscamos la mejor solución: cambio,
            reposición o devolución, según corresponda.
          </p>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Por higiene, los productos abiertos o usados no tienen cambio,
            salvo que hayan llegado en mal estado.
          </p>
        </section>
      </div>

      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-8 inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-white"
      >
        <MessageCircle className="h-4 w-4" aria-hidden />
        Tengo una pregunta
      </a>
    </main>
  );
}
