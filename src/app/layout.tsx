import type { Metadata, Viewport } from "next";
import { Archivo, IBM_Plex_Mono } from "next/font/google";
import { Movimiento } from "@/components/Movimiento";
import { Toasts } from "@/components/Shell";
import { StoreProvider } from "@/lib/store";
import "./globals.css";

// Voz de la marca: Archivo variable con el eje de ancho (wdth 62-125), como el
// HOLISTIC y el RACE del bidón. Una carga para texto y otra en cursiva para
// títulos y números grandes. Telemetría (sensores, lotes, gramos) en Plex Mono.
const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo", display: "swap" });
const archivoCursiva = Archivo({ subsets: ["latin"], axes: ["wdth"], style: "italic", variable: "--font-archivo-it", display: "swap" });
const plexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-plex-mono" });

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
    <html lang="es-AR" className={`${archivo.variable} ${archivoCursiva.variable} ${plexMono.variable}`}>
      <body>
        <StoreProvider>
          <Movimiento>
            {children}
            <Toasts />
          </Movimiento>
        </StoreProvider>
      </body>
    </html>
  );
}
