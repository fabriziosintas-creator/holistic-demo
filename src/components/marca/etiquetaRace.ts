// Medidas de la etiqueta dentro de la foto del bidón de 20 L (1086 x 1448 px).
// No tenemos foto del bidón violeta (PART 3): se arma con la rosa (PART 4)
// girando el tono hacia el violeta y corrigiendo la caja de cambios impresa
// (se borra el círculo del 4 y se marca el 3). Lo usan la foto (CSS + SVG) y
// el bidón 3D (canvas), con los mismos números.

/** Recorte de la etiqueta dentro de la foto, con un margen de plástico blanco. */
export const RECORTE = { x: 197, y: 507, w: 693, h: 561, W: 1086, H: 1448 };

/** Giro de tono de la etiqueta rosa a la violeta (grados, como el hue-rotate de CSS). */
export const GIRO_VIOLETA = -50;

/** Caja de cambios impresa en la etiqueta: posición de los números 3 y 4 (px de la foto). */
export const PARCHE = {
  cuatro: { x: 548, y: 737 },
  tres: { x: 530, y: 737 },
  /** Radio que tapa el círculo del 4 y radio del círculo nuevo del 3. */
  rBorrar: 13.5,
  rMarca: 11.5,
  blanco: "#f1eef6",
  violeta: "#8f78d2",
  tinta: "#17161a",
  fuente: "700 16px Archivo, Arial, sans-serif",
};

/** Matriz de hue-rotate (la misma de los filtros de CSS) aplicada a píxeles RGBA. */
export function girarTono(px: Uint8ClampedArray, grados: number) {
  const a = (grados * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const m = [
    0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928,
    0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.14, 0.072 - c * 0.072 - s * 0.283,
    0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072,
  ];
  for (let i = 0; i < px.length; i += 4) {
    const r = px[i];
    const g = px[i + 1];
    const b = px[i + 2];
    px[i] = m[0] * r + m[1] * g + m[2] * b;
    px[i + 1] = m[3] * r + m[4] * g + m[5] * b;
    px[i + 2] = m[6] * r + m[7] * g + m[8] * b;
  }
}

/** Dibuja la caja de cambios corregida (PART 3) sobre un canvas; dx, dy corren el origen.
 *  `blanco` es el blanco real de la etiqueta (se toma del canvas, al lado del 4). */
export function dibujarParche(ctx: CanvasRenderingContext2D, dx = 0, dy = 0, blanco: string = PARCHE.blanco) {
  const { cuatro, tres, rBorrar, rMarca } = PARCHE;
  ctx.save();
  ctx.translate(-dx, -dy);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = PARCHE.fuente;
  ctx.fillStyle = blanco;
  ctx.beginPath();
  ctx.arc(cuatro.x, cuatro.y, rBorrar, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PARCHE.tinta;
  ctx.fillText("4", cuatro.x, cuatro.y + 1);
  ctx.fillStyle = PARCHE.violeta;
  ctx.beginPath();
  ctx.arc(tres.x, tres.y, rMarca, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PARCHE.tinta;
  ctx.fillText("3", tres.x, tres.y + 1);
  ctx.restore();
}
