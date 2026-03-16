import prisma from "@/lib/db";
import { AFP_KEYS } from "./rates";

export async function getReglaVigente(
  clave: string,
  fecha?: Date
): Promise<number> {
  const targetDate = fecha ?? new Date();

  const regla = await prisma.reglaLegal.findFirst({
    where: {
      clave,
      vigenciaDesde: { lte: targetDate },
      OR: [
        { vigenciaHasta: null },
        { vigenciaHasta: { gte: targetDate } },
      ],
    },
    orderBy: { vigenciaDesde: "desc" },
  });

  if (!regla) {
    throw new Error(`Regla legal no encontrada: ${clave} para fecha ${targetDate.toISOString()}`);
  }

  return Number(regla.valor);
}

export async function getComisionAfp(nombreAfp: string): Promise<number> {
  const clave = AFP_KEYS[nombreAfp];
  if (!clave) {
    throw new Error(`AFP no reconocida: ${nombreAfp}`);
  }
  return getReglaVigente(clave);
}

export async function getTopeImponible(
  tipo: "afp" | "cesantia",
  fecha?: Date
): Promise<number> {
  const clave =
    tipo === "afp"
      ? "tope_imponible_afp_uf"
      : "tope_imponible_cesantia_uf";
  return getReglaVigente(clave, fecha);
}
