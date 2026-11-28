import type { NextConfig } from "next";

// Prototipo con datos de ejemplo: todo el estado vive en el cliente, así que
// no usamos cacheComponents. allowedDevOrigins permite abrir la demo desde el
// celular en la misma red (por ejemplo para escanear el QR de un lote).
const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.1.43", "192.168.*.*"],
  // Sin el ícono de Next en pantalla durante la demo.
  devIndicators: false,
};

export default nextConfig;
