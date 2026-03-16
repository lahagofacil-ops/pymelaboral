import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const session = await auth();
    if (!session?.user?.empresaId) {
      return NextResponse.json(
        { success: false, error: "No autorizado" },
        { status: 401 }
      );
    }

    const { id } = await context.params;

    const liquidacion = await prisma.liquidacion.findFirst({
      where: { id, empresaId: session.user.empresaId },
      include: {
        trabajador: {
          select: {
            id: true,
            rut: true,
            nombre: true,
            apellidoPaterno: true,
            apellidoMaterno: true,
            afp: true,
            salud: true,
            tasaSalud: true,
          },
        },
        empresa: {
          select: {
            razonSocial: true,
            rut: true,
            direccion: true,
            comuna: true,
          },
        },
      },
    });

    if (!liquidacion) {
      return NextResponse.json(
        { success: false, error: "Liquidación no encontrada" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: liquidacion });
  } catch (error) {
    console.error("Error al obtener liquidación:", error);
    return NextResponse.json(
      { success: false, error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
