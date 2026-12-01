import type { Rol } from "./data";

export interface NavItem {
  href: string;
  label: string;
  /** Roles que ven el módulo. Presidencia ve todo siempre. */
  roles: Rol[];
  /** Nombre del ícono en components/Icono.tsx */
  icono: string;
  /** Pantallas que se abren en otra pestaña (app del socio, vitrina, TV). */
  externa?: boolean;
}

const TODOS: Rol[] = ["presidencia", "cultivo", "dispensa", "tesoreria"];

/** Cada grupo toma un color de la marca: los cuatro de la Línea Race y el dorado de Elite. */
export const NAV: { grupo: string; color: string; items: NavItem[] }[] = [
  {
    grupo: "General",
    color: "#5fd38d",
    items: [
      { href: "/", label: "Inicio", roles: TODOS, icono: "inicio" },
      { href: "/asistente", label: "Asistente IA", roles: TODOS, icono: "asistente" },
      { href: "/ideas", label: "Mapa de ideas", roles: ["presidencia"], icono: "ideas" },
    ],
  },
  {
    grupo: "Club",
    color: "#5ec8e8",
    items: [
      { href: "/socios", label: "Socios", roles: ["presidencia", "dispensa", "tesoreria"], icono: "socios" },
      { href: "/dispensa", label: "Dispensa", roles: ["presidencia", "dispensa"], icono: "dispensa" },
      { href: "/fidelizacion", label: "Fidelización", roles: ["presidencia", "dispensa"], icono: "fidelizacion" },
      { href: "/salud", label: "Salud y bienestar", roles: ["presidencia", "dispensa"], icono: "salud" },
      { href: "/comunicacion", label: "Comunicación", roles: ["presidencia", "dispensa"], icono: "comunicacion" },
    ],
  },
  {
    grupo: "Cultivo",
    color: "#a98bf0",
    items: [
      { href: "/cultivo", label: "Salas y cultivo", roles: ["presidencia", "cultivo"], icono: "cultivo" },
      { href: "/automatizacion", label: "Automatización", roles: ["presidencia", "cultivo"], icono: "automatizacion" },
      { href: "/cosechas", label: "Cosechas y datos", roles: ["presidencia", "cultivo"], icono: "cosechas" },
      { href: "/calidad", label: "Calidad", roles: ["presidencia", "cultivo"], icono: "calidad" },
      { href: "/trazabilidad", label: "Trazabilidad", roles: ["presidencia", "cultivo", "dispensa"], icono: "trazabilidad" },
    ],
  },
  {
    grupo: "Gestión",
    color: "#f28ab8",
    items: [
      { href: "/finanzas", label: "Finanzas", roles: ["presidencia", "tesoreria"], icono: "finanzas" },
      { href: "/cumplimiento", label: "Legal y cumplimiento", roles: ["presidencia", "tesoreria"], icono: "cumplimiento" },
      { href: "/equipo", label: "Equipo", roles: TODOS, icono: "equipo" },
      { href: "/seguridad", label: "Seguridad", roles: ["presidencia"], icono: "seguridad" },
      { href: "/academia", label: "Academia y comunidad", roles: ["presidencia", "cultivo", "dispensa"], icono: "academia" },
    ],
  },
  {
    grupo: "Marca Holistic",
    color: "#e8b54d",
    items: [
      { href: "/growshop", label: "Growshop", roles: ["presidencia", "tesoreria"], icono: "growshop" },
      { href: "/fertilizantes", label: "Fertilizantes", roles: ["presidencia"], icono: "fertilizantes" },
      { href: "/logistica", label: "Logística", roles: ["presidencia", "tesoreria"], icono: "logistica" },
      { href: "/tipos", label: "Tipos de planta", roles: TODOS, icono: "cogollo" },
    ],
  },
  {
    grupo: "Pantallas",
    color: "#c9cdc9",
    items: [
      { href: "/socio", label: "App del socio", roles: TODOS, externa: true, icono: "socio" },
      { href: "/sumate", label: "Sumate a Holistic", roles: TODOS, externa: true, icono: "sumate" },
      { href: "/vitrina", label: "Vitrina de la sede", roles: TODOS, externa: true, icono: "vitrina" },
      { href: "/tv", label: "Tablero en la TV", roles: ["presidencia", "tesoreria"], externa: true, icono: "tv" },
      { href: "/comparador", label: "Comparador 3D", roles: TODOS, externa: true, icono: "fertilizantes" },
      { href: "/lote/L-2610-GG", label: "Pasaporte de lote", roles: TODOS, externa: true, icono: "lote" },
    ],
  },
];
