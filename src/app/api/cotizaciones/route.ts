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

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: any = { empresaId: session.user.empresaId };
    if (periodo) where.periodo = periodo;

    const cotizaciones = await prisma.cotizacion.findMany({
      where,
      include: {
        trabajador: {
          select: {
            id: true,
            nombre: true,
            apellidoPaterno: true,
            apellidoMaterno: true,
            rut: true,
            afp: true,
            salud: true,
          },
        },
      },
      orderBy: [{ periodo: "desc" }, { createdAt: "desc" }],
    });

    return NextResponse.json({ success: true, data: cotizaciones });
  } catch (error) {
    console.error("Error al obtener cotizaciones:", error);
    return NextResponse.json(
      { success: false, error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
