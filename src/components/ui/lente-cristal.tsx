import * as React from "react";

/**
 * Definiciones de la lente óptica compartida por la barra de navegación.
 *
 * `MAPA_LENTE` es un PNG de 32x32 con un campo radial: los canales R y G
 * codifican la dirección de muestreo (gris 128 = sin desplazamiento en el
 * centro) y crecen hacia el borde. `feDisplacementMap` usa ese mapa como
 * `in2`, así que el centro queda nítido y el borde refracta como una lente.
 *
 * Es una textura estática (sin feTurbulence ni JS por frame): el navegador
 * solo interpola la textura al componer el `backdrop-filter`. Chrome/Edge
 * aplican filtros SVG en `backdrop-filter`; Firefox/Safari ignoran la parte
 * SVG y conservan el vidrio tintado como fallback limpio.
 */
export const MAPA_LENTE =
  "data:image/png;base64," +
  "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" +
  "/A8K5wBbRi/3yAAAAABJRU5ErkJggg==";

/**
 * Filtro de lente óptica reutilizable. Debe montarse una sola vez por página
 * (dentro de un `<svg width=0 height=0>`), con un `id` único para evitar
 * colisiones si hubiera varias instancias.
 */
export function LenteCristalFilter({
  id,
  escala = 10,
}: {
  id: string;
  escala?: number;
}) {
  return (
    <filter
      id={id}
      x="0"
      y="0"
      width="100%"
      height="100%"
      colorInterpolationFilters="sRGB"
    >
      <feImage href={MAPA_LENTE} preserveAspectRatio="none" result="mapa" />
      <feDisplacementMap
        in="SourceGraphic"
        in2="mapa"
        scale={escala}
        xChannelSelector="R"
        yChannelSelector="G"
        result="refraccion"
      />
      <feColorMatrix in="refraccion" type="saturate" values="1.06" />
    </filter>
  );
}

/**
 * Monta las tres lentes de la familia óptica una sola vez por página.
 * Debe renderizarse en un único punto (p. ej. el layout de la landing) para
 * evitar IDs duplicados en el DOM.
 */
export function LenteCristalDefs() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width="0"
      height="0"
      className="pointer-events-none absolute -z-10 h-0 w-0 opacity-0"
    >
      <defs>
        <LenteCristalFilter id="lente-cristal" escala={10} />
        <LenteCristalFilter id="lente-cristal-compacta" escala={16} />
        <LenteCristalFilter id="lente-cristal-menu" escala={34} />
      </defs>
    </svg>
  );
}