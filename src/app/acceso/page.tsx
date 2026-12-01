import { AccesoCliente } from "@/components/acceso/AccesoCliente";
import { destinoSeguro } from "@/lib/acceso";

export const metadata = { title: "Acceso · Holistic Club" };

export default async function Acceso({ searchParams }: { searchParams: Promise<{ volver?: string; error?: string }> }) {
  const { volver, error } = await searchParams;
  return <AccesoCliente volver={destinoSeguro(volver)} error={!!error} hdri="/marca/hdri/estudio_1k.hdr" />;
}
