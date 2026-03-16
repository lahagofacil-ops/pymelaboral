import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.empresaId) {
      return NextResponse.json(
        { success: false, error: "No autorizado" },
        { status: 401 }
      );
    }

    const empresaId = session.user.empresaId;

    // Cotizaciones pendientes (sin pagar del mes actual)
    const now = new Date();
    const mesActual = `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, "0")}`;
    const cotizacionesPendientes = await prisma.cotizacion.count({
      where: {
        empresaId,
        periodo: mesActual,
        estadoPrevired: "PENDIENTE",
      },
    });

    // Vacaciones pendientes de aprobar
    const vacacionesPendientes = await prisma.vacacion.count({
      where: {
        empresaId,
        estado: "PENDIENTE",
      },
    });

    // Denuncias Karin activas (no cerradas)
    const denunciasActivas = await prisma.denunciaKarin.count({
      where: {
        empresaId,
        estado: { in: ["RECIBIDA", "EN_INVESTIGACION"] },
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        cotizaciones: cotizacionesPendientes,
        vacaciones: vacacionesPendientes,
        denuncias: denunciasActivas,
      },
    });
  } catch (error) {
    console.error("Error al obtener conteo:", error);
    return NextResponse.json(
      { success: false, error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
