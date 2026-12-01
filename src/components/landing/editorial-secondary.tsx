import { Reveal } from "./reveal";

export function EditorialSecondary() {
  return (
    <section className="section-wash relative overflow-hidden px-5 py-20 sm:py-28">
      <div
        aria-hidden
        className="halo-rose pointer-events-none absolute inset-0"
      />

      <div className="relative mx-auto max-w-2xl text-center">
        <Reveal variant="fade">
          <h2 className="editorial-sans text-2xl font-semibold leading-snug tracking-tight text-foreground sm:text-[2rem]">
            Pequeños lujos que se vuelven tu ritual diario
          </h2>
        </Reveal>

        <Reveal variant="rise" delay={120} className="mt-5">
          <p className="mx-auto max-w-xl text-sm leading-relaxed text-muted sm:text-base">
            Sin complicaciones: eliges, reservas y pagas por QR. Preparamos todo
            con calma para que solo tengas que disfrutarlo.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
