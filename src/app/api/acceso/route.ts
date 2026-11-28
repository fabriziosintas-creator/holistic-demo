import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_ACCESO, destinoSeguro, tokenDe } from "@/lib/acceso";

export async function POST(req: NextRequest) {
  const form = await req.formData();
  const clave = String(form.get("clave") ?? "").trim();
  const volver = destinoSeguro(String(form.get("volver") ?? "/"));
  const real = process.env.DEMO_PASSWORD;

  if (!real || clave !== real) {
    const url = req.nextUrl.clone();
    url.pathname = "/acceso";
    url.search = `?error=1&volver=${encodeURIComponent(volver)}`;
    return NextResponse.redirect(url, 303);
  }

  const res = NextResponse.redirect(new URL(volver, req.url), 303);
  res.cookies.set(COOKIE_ACCESO, await tokenDe(real), {
    httpOnly: true,
    secure: req.nextUrl.protocol === "https:",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}
