// Cortina de transmisión: en la tele, entre una repetición y otra pasa una
// placa con el logo. Acá esa placa es la ola del bidón (la S que separa foto y
// blanco en la etiqueta), con la H inclinada de la marca al medio. Tiene la ola
// adelante y atrás: cuando cubre toda la pantalla se cambia la vista y al
// seguir de largo descubre la siguiente. El color (currentColor) y el de la H
// (--h) los pone quien la anima, según la línea que viene.

import type { Ref } from "react";
import { Ola } from "@/components/marca2/Ola";
import s from "./pantallas.module.css";

// La H del isotipo (public/marca/holistic-isotipo.svg), sin el ®.
const H = "M20.3,20.7h20.3l-5.8,21.4h18.5l5.8-21.4h20.3L63.1,81.4H42.8l5.8-21.7H30.1l-5.8,21.7H4L20.3,20.7z";

export function Cortina({ ref }: { ref: Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} className={s.cortina} aria-hidden="true">
      <Ola className={`${s.cortinaOla} ${s.cortinaOlaAtras}`} respira={false} />
      <div className={s.cortinaPano}>
        <svg viewBox="0 0 100 100" className={s.cortinaH} focusable="false">
          <path d={H} />
        </svg>
      </div>
      <Ola className={s.cortinaOla} respira={false} />
    </div>
  );
}
