// Íconos de línea propios (24x24, trazo), sin dependencias.

const PATHS: Record<string, string[]> = {
  inicio: ["M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z"],
  asistente: ["M12 3l1.8 4.7 4.7 1.8-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z", "M19 14.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z"],
  ideas: ["M9 18h6", "M10 21h4", "M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"],
  socios: ["M12.5 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0z", "M2.5 20c.8-3.4 3.4-5.5 6.5-5.5s5.7 2.1 6.5 5.5", "M16 4.6a3.5 3.5 0 0 1 0 6.8", "M17.5 14.6c2.2.6 3.7 2.6 4 5.4"],
  dispensa: ["M8 3h8v3H8z", "M7 6h10l1 2.5V19a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V8.5z", "M6 11.5h12"],
  fidelizacion: ["M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6l-5.4 2.9 1.2-6-4.5-4.2 6.1-.7z"],
  salud: ["M20.8 8.6a5 5 0 0 0-8.8-3.2 5 5 0 0 0-8.8 3.2c0 5.4 8.8 11.4 8.8 11.4s8.8-6 8.8-11.4z", "M3.8 12h3.7l2-3 3 6 2-3h5.7"],
  comunicacion: ["M21 12a8 8 0 0 1-11.8 7L4 20.5l1.5-4.8A8 8 0 1 1 21 12z", "M8.5 12h.01M12 12h.01M15.5 12h.01"],
  cogollo: ["M12 2.5c3.2 3.4 5.2 6.7 5.2 9.8a5.2 5.2 0 0 1-10.4 0c0-3.1 2-6.4 5.2-9.8z", "M12 17.5V21.5", "M9.6 11.2h.01M14.4 11.2h.01", "M10 14.2c1.3.8 2.7.8 4 0"],
  cultivo: ["M12 21v-9", "M12 12C12 7 8.5 4 4 4c0 4.5 3.5 8 8 8z", "M12 14.5c0-4 3-7 8-7 0 4-3 7-8 7z"],
  automatizacion: ["M13 2 4 14h7l-1 8 9-12h-7z"],
  cosechas: ["M4 20V11", "M10 20V5", "M16 20v-7", "M21 20H3"],
  calidad: ["M9 3h6", "M10 3v6l-5.5 9.5A2 2 0 0 0 6.2 21.5h11.6a2 2 0 0 0 1.7-3L14 9V3", "M7.2 15h9.6"],
  trazabilidad: ["M8 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0z", "M20 5a2 2 0 1 1-4 0 2 2 0 0 1 4 0z", "M6 17V9a3 3 0 0 1 3-3h7", "M18 7v8a3 3 0 0 1-3 3H8"],
  finanzas: ["M3 7a2 2 0 0 1 2-2h13v4", "M3 7v11a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2z", "M16 14.5h.01"],
  cumplimiento: ["M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z", "M8.5 12l2.5 2.5 4.5-5"],
  equipo: ["M9 3.5h6v3H9z", "M9 5H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-3", "M9 14l2 2 4-4"],
  seguridad: ["M5 11h14v10H5z", "M8 11V7a4 4 0 0 1 8 0v4", "M12 15v2.5"],
  academia: ["M2 9l10-5 10 5-10 5z", "M6 11v5c3 2.5 9 2.5 12 0v-5", "M22 9v5"],
  growshop: ["M5 8h14l-1 13H6z", "M9 8V6a3 3 0 0 1 6 0v2"],
  fertilizantes: ["M8 6V3.5h5V6", "M6 6h9l3 3v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z", "M15 6l2-2.5h2.5", "M7 13h8", "M7 16.5h5"],
  logistica: ["M2 6h11v10H2z", "M13 9h4.5l3.5 3.5V16h-8", "M8 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0z", "M19 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0z"],
  socio: ["M7 2h10a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z", "M11 18h2"],
  sumate: ["M13 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0z", "M2.5 20.5c.9-3.6 3.4-5.6 6.5-5.6 1.6 0 3 .5 4.2 1.4", "M18.5 13v7M15 16.5h7"],
  vitrina: ["M3 4h18v12H3z", "M8 20h8", "M12 16v4"],
  tv: ["M3 12h4l3-8 4 16 3-8h4"],
  lote: ["M3 3h7v7H3z", "M14 3h7v7h-7z", "M3 14h7v7H3z", "M14 14h3v3h-3z", "M18 18h3v3h-3z", "M14 20.5h1.5", "M20.5 14v1.5"],
  chevron: ["M9 6l6 6-6 6"],
  gota: ["M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"],
  sol: ["M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z", "M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"],
  viento: ["M3 8h10a3 3 0 1 0-3-3", "M3 12h15a3 3 0 1 1-3 3", "M3 16h7"],
  termometro: ["M14 14.8V4.5a2 2 0 0 0-4 0v10.3a4 4 0 1 0 4 0z"],
  check: ["M5 12.5l4.5 4.5L19 7.5"],
  enviar: ["M21.5 2.5L11 13", "M21.5 2.5l-6.5 19-4-8.5-8.5-4z"],
  regalo: ["M3 8h18v4H3z", "M5 12v9h14v-9", "M12 8v13", "M12 8c-1.5-3-5-4-5-1.5S9.5 8 12 8zM12 8c1.5-3 5-4 5-1.5S14.5 8 12 8z"],
  alerta: ["M12 3l9.5 17h-19z", "M12 10v4.5", "M12 17.5h.01"],
  reloj: ["M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z", "M12 7v5l3 2"],
  externo: ["M14 4h6v6", "M20 4l-9 9", "M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"],
};

export function Icono({ nombre, size = 18, className }: { nombre: string; size?: number; className?: string }) {
  const d = PATHS[nombre] ?? PATHS.inicio;
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {d.map((p, i) => <path key={i} d={p} />)}
    </svg>
  );
}
