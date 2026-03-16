import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.empresaId) {
      return NextResponse.json(
        { success: false, error: "No autorizado" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const periodo = searchParams.get("periodo");
    const trabajadorId = searchParams.get("trabajadorId");

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: any = { empresaId: session.user.empresaId };

    if (trabajadorId) where.trabajadorId = trabajadorId;

    // WORKER: solo puede ver su propia asistencia
    if (session.user.role === "WORKER") {
      if (!session.user.trabajadorId) {
        return NextResponse.json({ success: true, data: [] });
      }
      where.trabajadorId = session.user.trabajadorId;
    }

    if (periodo) {
      const [anio, mes] = periodo.split("-").map(Number);
      const inicioMes = new Date(anio, mes - 1, 1);
      const finMes = new Date(anio, mes, 0);
      where.fecha = { gte: inicioMes, lte: finMes };
    }

    const registros = await prisma.asistencia.findMany({
      where,
      include: {
        trabajador: {
          select: {
            id: true,
            nombre: true,
            apellidoPaterno: true,
            apellidoMaterno: true,
            rut: true,
          },
        },
      },
      orderBy: [{ fecha: "desc" }, { createdAt: "desc" }],
    });

    return NextResponse.json({ success: true, data: registros });
  } catch (error) {
    console.error("Error al obtener asistencia:", error);
    return NextResponse.json(
      { success: false, error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
