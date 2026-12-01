import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_ACCESO, destinoSeguro, tokenDe } from "@/lib/acceso";

// Acepta dos formas: el formulario común (responde con redirección 303) y el
// ingreso desde la pantalla animada, que pide JSON para saber si la clave era
// correcta antes de largar la animación de salida.
export async function POST(req: NextRequest) {
  const form = await req.formData();
  const clave = String(form.get("clave") ?? "").trim();
  const volver = destinoSeguro(String(form.get("volver") ?? "/"));
  const real = process.env.DEMO_PASSWORD;
  const quiereJson = (req.headers.get("accept") ?? "").includes("application/json");

  if (!real || clave !== real) {
    if (quiereJson) return NextResponse.json({ ok: false }, { status: 401 });
    const url = req.nextUrl.clone();
    url.pathname = "/acceso";
    url.search = `?error=1&volver=${encodeURIComponent(volver)}`;
    return NextResponse.redirect(url, 303);
  }

  const res = quiereJson ? NextResponse.json({ ok: true, volver }) : NextResponse.redirect(new URL(volver, req.url), 303);
  res.cookies.set(COOKIE_ACCESO, await tokenDe(real), {
    httpOnly: true,
    secure: req.nextUrl.protocol === "https:",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  // Marca de un solo uso: el panel muestra la intro del portal al entrar (components/intro).
  res.cookies.set("holistic_intro", "1", {
    secure: req.nextUrl.protocol === "https:",
    sameSite: "lax",
    path: "/",
    maxAge: 120,
  });
  return res;
}
