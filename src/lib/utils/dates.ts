import { addDays, isWeekend, format } from "date-fns";
import prisma from "@/lib/db";

export async function esFeriado(fecha: Date): Promise<boolean> {
  const dateStr = format(fecha, "yyyy-MM-dd");
  const feriado = await prisma.feriado.findUnique({
    where: { fecha: new Date(dateStr) },
  });
  return feriado !== null;
}

export async function diasHabilesEntre(
  desde: Date,
  hasta: Date
): Promise<number> {
  let count = 0;
  let current = new Date(desde);

  while (current <= hasta) {
    if (!isWeekend(current)) {
      const isFeriado = await esFeriado(current);
      if (!isFeriado) {
        count++;
      }
    }
    current = addDays(current, 1);
  }

  return count;
}

export async function proximosDiasHabiles(
  desde: Date,
  cantidad: number
): Promise<Date> {
  let count = 0;
  let current = new Date(desde);

  while (count < cantidad) {
    current = addDays(current, 1);
    if (!isWeekend(current)) {
      const isFeriado = await esFeriado(current);
      if (!isFeriado) {
        count++;
      }
    }
  }

  return current;
}
