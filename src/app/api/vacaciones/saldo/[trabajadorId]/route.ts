import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";
import { calcularVacaciones } from "@/lib/legal-engine/vacation";

export async function GET(
  request: NextRequest,
  props: { params: Promise<{ trabajadorId: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.empresaId) {
      return NextResponse.json(
        { success: false, error: "No autorizado" },
        { status: 401 }
      );
    }

    const { trabajadorId } = await props.params;

    const trabajador = await prisma.trabajador.findFirst({
      where: {
        id: trabajadorId,
        empresaId: session.user.empresaId,
      },
      include: {
        empresa: { select: { region: true } },
      },
    });

    if (!trabajador) {
      return NextResponse.json(
        { success: false, error: "Trabajador no encontrado" },
        { status: 404 }
      );
    }

    const vacaciones = await prisma.vacacion.findMany({
      where: { trabajadorId, empresaId: session.user.empresaId },
    });

    const vacacionesTomadas = vacaciones.map((v) => ({
      fechaDesde: new Date(v.fechaDesde),
      fechaHasta: new Date(v.fechaHasta),
      diasHabiles: v.diasHabiles,
      estado: v.estado,
    }));

    const saldo = calcularVacaciones(
      new Date(trabajador.fechaIngreso),
      vacacionesTomadas,
      trabajador.empresa?.region || undefined
    );

    return NextResponse.json({ success: true, data: saldo });
  } catch (error) {
    console.error("Error al obtener saldo:", error);
    return NextResponse.json(
      { success: false, error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
