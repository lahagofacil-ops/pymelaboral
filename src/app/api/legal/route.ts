import { NextResponse } from "next/server";
import prisma from "@/lib/db";

export async function GET() {
  try {
    const now = new Date();

    const reglas = await prisma.reglaLegal.findMany({
      where: {
        vigenciaDesde: { lte: now },
        OR: [
          { vigenciaHasta: null },
          { vigenciaHasta: { gte: now } },
        ],
      },
      orderBy: { clave: "asc" },
    });

    const feriados = await prisma.feriado.findMany({
      where: {
        fecha: { gte: now },
      },
      orderBy: { fecha: "asc" },
      take: 10,
    });

    return NextResponse.json({
      success: true,
      data: { reglas, feriados },
    });
  } catch (error) {
    console.error("Error al obtener reglas legales:", error);
    return NextResponse.json(
      { success: false, error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
