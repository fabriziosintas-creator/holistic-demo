// Acceso con contraseña para la versión publicada en un servidor de prueba.
// Si DEMO_PASSWORD no está definida (por ejemplo en la compu local), no se pide clave.

export const COOKIE_ACCESO = "holistic_demo";

/** Token que se guarda en la cookie: hash de la clave, nunca la clave en texto. */
export async function tokenDe(clave: string): Promise<string> {
  const datos = new TextEncoder().encode("holistic-demo:" + clave);
  const hash = await crypto.subtle.digest("SHA-256", datos);
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Solo rutas internas, para no redirigir a otro sitio. */
export function destinoSeguro(v: string | null | undefined): string {
  return v && v.startsWith("/") && !v.startsWith("//") ? v : "/";
}
