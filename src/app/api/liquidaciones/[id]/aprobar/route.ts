import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PUT(_request: Request, context: RouteContext) {
  try {
    const session = await auth();
    if (!session?.user?.empresaId || !session?.user?.id) {
      return NextResponse.json(
        { success: false, error: "No autorizado" },
        { status: 401 }
      );
    }

    const { id } = await context.params;

    const liquidacion = await prisma.liquidacion.findFirst({
      where: { id, empresaId: session.user.empresaId },
    });

    if (!liquidacion) {
      return NextResponse.json(
        { success: false, error: "Liquidación no encontrada" },
        { status: 404 }
      );
    }

    if (liquidacion.estado === "PAGADA") {
      return NextResponse.json(
        { success: false, error: "No se puede modificar una liquidación pagada" },
        { status: 400 }
      );
    }

    const updated = await prisma.liquidacion.update({
      where: { id },
      data: {
        estado: "APROBADA",
        aprobadoPor: session.user.id,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        empresaId: session.user.empresaId,
        accion: "APROBAR_LIQUIDACION",
        recursoId: id,
        detalles: { periodo: liquidacion.periodo, trabajadorId: liquidacion.trabajadorId },
      },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("Error al aprobar liquidación:", error);
    return NextResponse.json(
      { success: false, error: "Error al aprobar liquidación" },
      { status: 500 }
    );
  }
}
