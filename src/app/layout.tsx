import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Inter } from "next/font/google";
import { Toasts } from "@/components/Shell";
import { StoreProvider } from "@/lib/store";
import "./globals.css";

// Tipografía de Apple (SF Pro) vía fuente del sistema. SF Pro no se puede incrustar
// en la web por licencia: en Mac y iPhone se ve SF Pro real; en Windows y Android,
// Inter, que es la alternativa libre más parecida.
// Cursiva pesada (800-900) para títulos y números grandes: la voz del logo y de "RACE".
const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800", "900"], style: ["normal", "italic"], variable: "--font-inter" });
const plexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex-mono" });

export const metadata: Metadata = {
  title: "Holistic Club · Sistema integral",
  description: "Prototipo del sistema integral para el club y el growshop Holistic. Datos de ejemplo.",
  // Demo privada: que no la indexen los buscadores.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#0f3a22",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-AR" className={`${inter.variable} ${plexMono.variable}`}>
      <body>
        <StoreProvider>
          {children}
          <Toasts />
        </StoreProvider>
      </body>
    </html>
  );
}
