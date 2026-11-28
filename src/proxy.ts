import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_ACCESO, tokenDe } from "@/lib/acceso";

// Pide contraseña antes de cualquier pantalla cuando DEMO_PASSWORD está configurada.
export async function proxy(req: NextRequest) {
  const clave = process.env.DEMO_PASSWORD;
  if (!clave) return NextResponse.next();

  const { pathname, search } = req.nextUrl;
  if (pathname === "/acceso" || pathname === "/api/acceso") return NextResponse.next();

  const token = req.cookies.get(COOKIE_ACCESO)?.value;
  if (token && token === (await tokenDe(clave))) return NextResponse.next();

  const url = req.nextUrl.clone();
  url.pathname = "/acceso";
  url.search = `?volver=${encodeURIComponent(pathname + search)}`;
  return NextResponse.redirect(url);
}

export const config = {
  // /marca/ (logo y bidones) queda libre: la pantalla de acceso los muestra antes de entrar.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt|marca/).*)"],
};
