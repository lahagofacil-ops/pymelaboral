import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";

export async function PUT(
  request: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.empresaId || !session?.user?.id) {
      return NextResponse.json(
        { success: false, error: "No autorizado" },
        { status: 401 }
      );
    }

    const { id } = await props.params;
    const body = await request.json();

    const vacacion = await prisma.vacacion.findFirst({
      where: { id, empresaId: session.user.empresaId },
    });

    if (!vacacion) {
      return NextResponse.json(
        { success: false, error: "Solicitud no encontrada" },
        { status: 404 }
      );
    }

    if (vacacion.estado !== "PENDIENTE") {
      return NextResponse.json(
        { success: false, error: "Solo se pueden rechazar solicitudes pendientes" },
        { status: 400 }
      );
    }

    const updated = await prisma.vacacion.update({
      where: { id },
      data: {
        estado: "RECHAZADA",
        observacion: body.motivo || "Rechazada por el empleador",
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        empresaId: session.user.empresaId,
        accion: "RECHAZAR_VACACION",
        recursoId: id,
        detalles: { motivo: body.motivo },
      },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("Error al rechazar vacación:", error);
    return NextResponse.json(
      { success: false, error: "Error al rechazar solicitud" },
      { status: 500 }
    );
  }
}
