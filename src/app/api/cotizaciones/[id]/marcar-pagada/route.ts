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

    const cotizacion = await prisma.cotizacion.findFirst({
      where: { id, empresaId: session.user.empresaId },
    });

    if (!cotizacion) {
      return NextResponse.json(
        { success: false, error: "Cotización no encontrada" },
        { status: 404 }
      );
    }

    if (cotizacion.estadoPrevired === "PAGADA") {
      return NextResponse.json(
        { success: false, error: "La cotización ya está pagada" },
        { status: 400 }
      );
    }

    const updated = await prisma.cotizacion.update({
      where: { id },
      data: {
        estadoPrevired: "PAGADA",
        fechaPago: new Date(),
      },
    });

    // Also update the linked liquidación to PAGADA
    await prisma.liquidacion.update({
      where: { id: cotizacion.liquidacionId },
      data: { estado: "PAGADA" },
    });

    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        empresaId: session.user.empresaId,
        accion: "MARCAR_COTIZACION_PAGADA",
        recursoId: id,
        detalles: { periodo: cotizacion.periodo, trabajadorId: cotizacion.trabajadorId },
      },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("Error al marcar cotización pagada:", error);
    return NextResponse.json(
      { success: false, error: "Error al marcar cotización como pagada" },
      { status: 500 }
    );
  }
}
