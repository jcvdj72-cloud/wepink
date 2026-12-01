import { Reveal } from "./reveal";

type EditorialIntroProps = {
  storeName: string;
  tagline: string;
};

export function EditorialIntro({ storeName, tagline }: EditorialIntroProps) {
  return (
    <section className="relative overflow-hidden section-ambient px-5 pt-16 pb-24 sm:pt-20 sm:py-32">
      <div
        aria-hidden
        className="halo-primary pointer-events-none absolute inset-0"
      />

      <div className="relative mx-auto max-w-3xl text-center">
        <p className="eyebrow">{storeName}</p>

        <Reveal variant="sweep" className="mt-6">
          {/* Superficie sutil para mejorar contraste/legibilidad sobre el
              fondo, sin cambiar la fuente ni la animación. */}
          <h2 className="rounded-2xl bg-surface/40 px-4 py-2 text-[2.65rem] leading-[1.08] text-foreground shadow-[0_8px_30px_-18px_var(--foreground)] backdrop-blur-[2px] break-words sm:text-5xl">
            <span className="sweep-line">
              <span>Un ritual de belleza</span>
            </span>
            <span className="sweep-line">
              <span>hecho a tu medida</span>
            </span>
          </h2>
        </Reveal>

        <Reveal variant="rise" delay={140} className="mt-7">
          <p className="mx-auto max-w-xl text-sm leading-relaxed text-muted sm:text-base">
            {tagline}. Elegimos cada producto pensando en tu cabello, tu piel,
            tus aromas y tu bienestar, con marcas que nos gustan de verdad y
            una atención cercana, de persona a persona.
          </p>
          <span
            aria-hidden
            className="mx-auto mt-9 block h-px w-14 bg-primary/70"
          />
        </Reveal>
      </div>
    </section>
  );
}
