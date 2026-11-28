// Motor del asistente de la directiva (demo): detecta la intención con palabras
// clave y arma la respuesta con los datos vivos del store. En el sistema real
// responde Claude con estos mismos datos y también funciona por WhatsApp.

import { CUOTA_MENSUAL, GEN, GENETICAS, GENETICAS_DISPONIBLES, PROYECCION, enRango, type GeneticaId } from "@/lib/data";
import { MES_ACTUAL, PROXIMA_COSECHA, UMBRAL_STOCK, costoPorGramo } from "@/lib/data/operacion";
import { HOY, dias, fechaCorta, fechaDiaMes, fmt, money } from "@/lib/format";
import { personaPorId, salaEnAlerta, type Store } from "@/lib/store";

export interface FilaRespuesta {
  label: string;
  valor: string;
  color?: string;
  tono?: "ok" | "warn" | "crit";
}

export interface Respuesta {
  texto: string;
  filas?: FilaRespuesta[];
  link?: { href: string; label: string };
  sugerencias?: string[];
  intencion: string;
}

export const SUGERENCIAS = [
  "¿Quiénes deben la cuota?",
  "¿Qué genética va a faltar?",
  "¿Cómo están las salas?",
  "¿Qué REPROCANN vencen este mes?",
  "¿Cuál es la flor más pedida?",
  "¿Cuánto cosechamos de Gorilla este año?",
  "¿Cuánto stock hay de cada genética?",
  "¿Cuántos retiros hubo hoy?",
  "¿Cuánto nos cuesta producir un gramo?",
  "¿Qué lote está en cuarentena?",
  "¿Quién está a cargo de cada sala?",
];

export const normalizar = (t: string) =>
  t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[¿?¡!.,;:]/g, " ").replace(/\s+/g, " ").trim();

const ALIAS: [GeneticaId, RegExp][] = [
  ["gorilla", /gorilla|\bgg\b|glue/],
  ["amnesia", /amnesia|haze/],
  ["northern", /northern|lights|\bnl\b/],
  ["bluedream", /blue|dream/],
  ["critical", /critical|critica/],
  ["purple", /purple|punch/],
];

function genDe(q: string): GeneticaId | undefined {
  return ALIAS.find(([, re]) => re.test(q))?.[0];
}

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

export function responder(pregunta: string, st: Store): Respuesta {
  const q = normalizar(pregunta);
  const gen = genDe(q);

  /* ----- Quién está a cargo de cada sala ----- */
  if (/a cargo|responsable|quien (esta|maneja|cuida|atiende)|encargad/.test(q)) {
    return {
      intencion: "responsables",
      texto: "Así está repartido el cultivo hoy. Cada responsable recibe las alertas de su sala por WhatsApp.",
      filas: st.salas.map((s) => {
        const p = personaPorId(s.responsable);
        return { label: s.nombre, valor: p ? `${p.nombre} · ${p.puesto.toLowerCase()}` : "—" };
      }),
      link: { href: "/equipo", label: "Ver equipo" },
    };
  }

  /* ----- Lotes en cuarentena ----- */
  if (/cuarentena|bloquead|botrytis|retenid|frenad/.test(q)) {
    const c = st.lotes.filter((l) => l.estado === "Cuarentena");
    if (!c.length) return { intencion: "cuarentena", texto: "No hay ningún lote en cuarentena ahora mismo. Todos los lotes con stock están liberados." };
    return {
      intencion: "cuarentena",
      texto: `${c.length === 1 ? "Hay un lote" : `Hay ${c.length} lotes`} en cuarentena, sin dispensar hasta que se libere.${c.length === 1 && c[0].motivoEstado ? ` Motivo: ${c[0].motivoEstado}` : ""}`,
      filas: c.map((l) => ({ label: `${l.id} · ${GEN[l.gen].nombre}`, valor: `${l.stock} g retenidos`, color: GEN[l.gen].color, tono: "crit" })),
      link: { href: "/calidad", label: "Abrir en Calidad" },
    };
  }

  /* ----- Cuánto cosechamos ----- */
  if (/cosech|produjimos|sacamos|rindio|rendimiento/.test(q)) {
    if (gen) {
      const ls = st.lotes.filter((l) => l.gen === gen && l.cosecha.startsWith(HOY.slice(0, 4)));
      if (!ls.length) {
        const p = PROXIMA_COSECHA[gen];
        return { intencion: "cosecha", texto: `Este año todavía no cosechamos ${GEN[gen].nombre}. ${GEN[gen].proxima ?? ""} La primera tanda está prevista para el ${fechaCorta(p.fecha)}.`.replace(/\s+/g, " ") };
      }
      const seco = ls.reduce((a, l) => a + l.pesoSeco, 0);
      const curado = ls.filter((l) => l.estado === "En curado");
      return {
        intencion: "cosecha",
        texto: `En ${HOY.slice(0, 4)} cosechamos ${fmt(seco)} g en seco de ${GEN[gen].nombre} en ${plural(ls.length - curado.length, "lote", "lotes")}${curado.length ? `, más ${curado.map((l) => `el ${l.id}, que está en curado (${fmt(l.pesoHumedo)} g en húmedo)`).join(" y ")}` : ""}.`,
        filas: ls.map((l) => ({
          label: `${l.id} · ${fechaDiaMes(l.cosecha)}`,
          valor: l.estado === "En curado" ? `${fmt(l.pesoHumedo)} g húmedo` : `${fmt(l.pesoSeco)} g seco · ${l.plantas} plantas`,
          color: GEN[gen].color,
        })),
        link: { href: "/cosechas", label: "Ver cosechas" },
      };
    }
    const porGen = GENETICAS_DISPONIBLES.map((g) => ({ g, seco: st.lotes.filter((l) => l.gen === g.id && l.cosecha.startsWith(HOY.slice(0, 4))).reduce((a, l) => a + l.pesoSeco, 0) }));
    return {
      intencion: "cosecha",
      texto: `En ${HOY.slice(0, 4)} llevamos ${fmt(porGen.reduce((a, x) => a + x.seco, 0))} g en seco entre todas las genéticas. Si querés el detalle, preguntame por una, por ejemplo "¿cuánto cosechamos de Gorilla?".`,
      filas: porGen.sort((a, b) => b.seco - a.seco).map(({ g, seco }) => ({ label: g.nombre, valor: `${fmt(seco)} g`, color: g.color })),
    };
  }

  /* ----- Quiénes deben la cuota ----- */
  if (/\bdeb|cuota|deuda|moros|adeud|no pag|sin pagar/.test(q)) {
    const d = st.socios.filter((s) => s.cuota !== "Al día");
    if (!d.length) return { intencion: "deudores", texto: "Nadie debe la cuota: todos los socios están al día." };
    const dos = d.filter((s) => s.cuota === "Debe 2 meses");
    const total = d.reduce((a, s) => a + (s.cuota === "Debe 2 meses" ? 2 : 1) * CUOTA_MENSUAL, 0);
    return {
      intencion: "deudores",
      texto: `${plural(d.length, "socio debe", "socios deben")} la cuota (${money(total)} en total). ${dos.length ? `${plural(dos.length, "debe", "deben")} dos meses y no puede${dos.length === 1 ? "" : "n"} retirar hasta regularizar. ` : ""}Todos recibieron el link de MercadoPago y el sistema reintenta el cobro en 3 días.`,
      filas: d.slice(0, 10).map((s) => ({ label: `${s.nombre} #${s.n}`, valor: s.cuota, tono: s.cuota === "Debe 2 meses" ? "crit" : "warn" })),
      link: { href: "/finanzas", label: "Reintentar cobros en Finanzas" },
    };
  }

  /* ----- REPROCANN por vencer ----- */
  if (/reprocann|venc|autoriz|renov/.test(q)) {
    const v = st.socios.filter((s) => dias(s.vence) >= 0 && dias(s.vence) <= 30).sort((a, b) => a.vence.localeCompare(b.vence));
    const vencidos = st.socios.filter((s) => dias(s.vence) < 0);
    return {
      intencion: "reprocann",
      texto: `${plural(v.length, "socio tiene", "socios tienen")} el REPROCANN por vencer en los próximos 30 días${vencidos.length ? ` y ${plural(vencidos.length, "ya está vencido", "ya están vencidos")}` : ""}. Ya recibieron el recordatorio con el paso a paso para renovar.`,
      filas: v.slice(0, 10).map((s) => ({ label: `${s.nombre} #${s.n}`, valor: `${fechaCorta(s.vence)} · en ${dias(s.vence)} días`, tono: dias(s.vence) <= 7 ? "crit" : "warn" })),
      link: { href: "/socios", label: "Ver socios" },
    };
  }

  /* ----- Qué genética va a faltar ----- */
  if (/falt|quedar(nos)? sin|alcanza|sembrar|siembra|escase/.test(q)) {
    const filas = PROYECCION.map((p) => {
      const cubre = Math.round((p.cosecha / (p.demanda * 3)) * 100);
      const diasStock = Math.floor(st.stock[p.gen] / (p.demanda / 30));
      return { p, cubre, diasStock };
    }).sort((a, b) => a.cubre - b.cubre);
    const faltan = filas.filter((f) => f.cubre < 100);
    return {
      intencion: "faltar",
      texto: faltan.length
        ? `${faltan.map((f) => GEN[f.p.gen].nombre).join(" y ")} ${faltan.length === 1 ? "va" : "van"} a faltar: la cosecha de los próximos 90 días cubre ${faltan.map((f) => `${f.cubre}%`).join(" y ")} de lo que piden los socios. Conviene sembrar esta semana.`
        : "Con la cosecha proyectada no debería faltar ninguna genética en los próximos 90 días.",
      filas: filas.map((f) => ({ label: GEN[f.p.gen].nombre, valor: `cosecha cubre ${f.cubre}% · stock para ${f.diasStock} días`, color: GEN[f.p.gen].color, tono: f.cubre < 100 ? "crit" : "ok" })),
      link: { href: "/cosechas", label: "Ver sugerencia de siembra" },
    };
  }

  /* ----- Flor más pedida ----- */
  if (/pedid|elegid|retiran mas|mas retir|favorit|popular|preferid|mas sale|top/.test(q)) {
    const mes = st.retiros.filter((r) => r.fecha.startsWith(HOY.slice(0, 7)) && !r.anulado);
    const tot = mes.reduce((a, r) => a + r.gramos, 0) || 1;
    const filas = GENETICAS_DISPONIBLES.map((g) => ({ g, v: mes.filter((r) => r.gen === g.id).reduce((a, r) => a + r.gramos, 0) })).sort((a, b) => b.v - a.v);
    return {
      intencion: "pedida",
      texto: `En noviembre la más pedida es ${filas[0].g.nombre}: ${fmt(filas[0].v)} g, el ${Math.round((filas[0].v / tot) * 100)}% de todo lo dispensado. Le sigue ${filas[1].g.nombre}.`,
      filas: filas.map(({ g, v }) => ({ label: g.nombre, valor: `${fmt(v)} g · ${Math.round((v / tot) * 100)}%`, color: g.color })),
    };
  }

  /* ----- Retiros de hoy ----- */
  if (/retir|dispens|entreg/.test(q)) {
    const hoy = st.retiros.filter((r) => r.fecha === HOY);
    const ok = hoy.filter((r) => !r.anulado);
    const anul = hoy.length - ok.length;
    return {
      intencion: "retiros",
      texto: `Hoy hubo ${plural(ok.length, "retiro", "retiros")} por ${ok.reduce((a, r) => a + r.gramos, 0)} g${anul ? ` (y ${plural(anul, "anulado", "anulados")}, que quedan registrados)` : ""}. Ninguno superó el cupo: el sistema bloquea antes de entregar.`,
      filas: ok.slice(0, 10).map((r) => ({ label: `${r.hora} · ${st.socio(r.socio)?.nombre ?? r.socio}`, valor: `${r.gramos} g ${GEN[r.gen].nombre}`, color: GEN[r.gen].color })),
      link: { href: "/dispensa", label: "Ir a dispensa" },
    };
  }

  /* ----- Costo por gramo ----- */
  if (/costo|cuesta|gramo|producir|sale producir/.test(q)) {
    const c = costoPorGramo(MES_ACTUAL);
    const orden = [...c.filas].sort((a, b) => b.porGramo - a.porGramo);
    const cara = orden[0];
    const barata = orden[orden.length - 1];
    const filtro = gen ? c.filas.filter((f) => f.gen === gen) : orden;
    return {
      intencion: "costo",
      texto: gen && filtro[0]
        ? `En noviembre producir un gramo de ${GEN[gen].nombre} costó ${money(filtro[0].porGramo)}. El promedio del club fue ${money(c.promedio)}.`
        : `En noviembre producir un gramo costó ${money(c.promedio)} en promedio. La más cara es ${GEN[cara.gen].nombre} (${money(cara.porGramo)}), por sus ${GEN[cara.gen].semanasFlora} semanas de floración; la más barata, ${GEN[barata.gen].nombre} (${money(barata.porGramo)}).`,
      filas: filtro.map((f) => ({ label: GEN[f.gen].nombre, valor: `${money(f.porGramo)} por gramo`, color: GEN[f.gen].color })),
      link: { href: "/finanzas", label: "Ver cómo se calcula" },
    };
  }

  /* ----- Stock ----- */
  if (/stock|cuanto hay|cuanta hay|queda|disponib|frasco|inventario/.test(q)) {
    const cuar = st.lotes.filter((l) => l.estado === "Cuarentena");
    if (gen) {
      const ls = st.lotes.filter((l) => l.gen === gen && l.estado === "Disponible" && l.stock > 0);
      const g = st.stock[gen];
      return {
        intencion: "stock",
        texto: g > 0
          ? `Quedan ${fmt(g)} g de ${GEN[gen].nombre} en ${plural(ls.length, "lote disponible", "lotes disponibles")}. ${g < UMBRAL_STOCK[gen] ? `Está bajo el mínimo de ${UMBRAL_STOCK[gen]} g; la próxima tanda entra el ${fechaCorta(PROXIMA_COSECHA[gen].fecha)}.` : "Está por encima del mínimo."}`
          : `No hay stock de ${GEN[gen].nombre} para dispensar. La próxima tanda entra el ${fechaCorta(PROXIMA_COSECHA[gen].fecha)}.`,
        filas: ls.map((l) => ({ label: l.id, valor: `${fmt(l.stock)} g`, color: GEN[gen].color })),
      };
    }
    const tot = Object.values(st.stock).reduce((a, b) => a + b, 0);
    return {
      intencion: "stock",
      texto: `Hay ${fmt(tot)} g disponibles para dispensar.${cuar.length ? ` No cuento ${cuar.map((l) => `${l.stock} g del ${l.id}`).join(", ")}, que está en cuarentena.` : ""}`,
      filas: GENETICAS.filter((g) => g.disponible).map((g) => ({ label: g.nombre, valor: `${fmt(st.stock[g.id])} g${st.stock[g.id] < UMBRAL_STOCK[g.id] ? " · bajo el mínimo" : ""}`, color: g.color, tono: st.stock[g.id] < UMBRAL_STOCK[g.id] ? "warn" : undefined })),
      link: { href: "/dispensa", label: "Ver stock en dispensa" },
    };
  }

  /* ----- Salas ----- */
  if (/sala|clima|humedad|temperatura|sensor|cultivo|plantas/.test(q)) {
    const alerta = st.salas.filter(salaEnAlerta);
    return {
      intencion: "salas",
      texto: alerta.length
        ? `${plural(st.salas.length - alerta.length, "sala está", "salas están")} en rango. ${alerta.map((s) => `${s.nombre.split(" · ")[0]} está fuera de rango (${s.t.toFixed(1)} °C, ${s.h}%)`).join("; ")}; las reglas automáticas ya están actuando.`
        : "Las cuatro salas están en rango ahora mismo. Te aviso si algo se sale.",
      filas: st.salas.map((s) => ({
        label: s.nombre,
        valor: `${s.t.toFixed(1)} °C · ${s.h}% · ${s.co2} ppm`,
        tono: salaEnAlerta(s) ? "warn" : enRango(s.h, s.obj.h) ? "ok" : "warn",
      })),
      link: { href: "/cultivo", label: "Abrir salas" },
    };
  }

  /* ----- Socios ----- */
  if (/cuantos socios|socios activos|padron/.test(q)) {
    return { intencion: "socios", texto: `Hay ${st.socios.length} socios activos. ${st.socios.filter((s) => s.cuota === "Al día").length} están al día con la cuota.`, link: { href: "/socios", label: "Ver socios" } };
  }

  return {
    intencion: "no-entendi",
    texto: "No entendí la pregunta. Por ahora sé responder sobre cuotas, stock, salas, REPROCANN, retiros, cosechas, costos y lotes. Probá con alguna de estas:",
    sugerencias: SUGERENCIAS.slice(0, 5),
  };
}
