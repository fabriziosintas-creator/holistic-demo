// Códigos de góndola del growshop (letra chica en mono). De ejemplo.
// Va aparte para que GrowshopBloques, que también usa /fertilizantes, no
// arrastre la góndola ni sus fotos.

const ABREV: Record<string, string> = {
  "pro-enraizante": "PEN", "pro-vegetativo": "PVE", "pro-preflora": "PPF", "pro-flora": "PFL",
  "elite-a": "ELA", "elite-b": "ELB",
  "race-1": "RC1", "race-2": "RC2", "race-3a": "R3A", "race-3b": "R3B", "race-4": "RC4",
  bio: "BIO", cloner: "CLN", day0: "DY0",
};

/** Código de góndola de ejemplo: HL-RC1-500. */
export const codigoSku = (prodId: string, tam: number) => `HL-${ABREV[prodId] ?? prodId.slice(0, 3).toUpperCase()}-${tam}`;
