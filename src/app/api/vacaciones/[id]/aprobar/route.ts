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
        { success: false, error: "Solo se pueden aprobar solicitudes pendientes" },
        { status: 400 }
      );
    }

    // Approve
    const updated = await prisma.vacacion.update({
      where: { id },
      data: {
        estado: "APROBADA",
        aprobadoPor: session.user.id,
      },
    });

    // Create attendance records for vacation days
    const desde = new Date(vacacion.fechaDesde);
    const hasta = new Date(vacacion.fechaHasta);
    const current = new Date(desde);

    const feriados = await prisma.feriado.findMany({
      where: { fecha: { gte: desde, lte: hasta } },
    });
    const feriadoSet = new Set(
      feriados.map((f) => new Date(f.fecha).toISOString().split("T")[0])
    );

    while (current <= hasta) {
      const diaSemana = current.getDay();
      const fechaStr = current.toISOString().split("T")[0];

      // Only create for business days
      if (diaSemana !== 0 && diaSemana !== 6 && !feriadoSet.has(fechaStr)) {
        const fechaDate = new Date(
          current.getFullYear(),
          current.getMonth(),
          current.getDate()
        );

        try {
          await prisma.asistencia.create({
            data: {
              empresaId: session.user.empresaId,
              trabajadorId: vacacion.trabajadorId,
              fecha: fechaDate,
              tipoDia: "VACACION",
              observacion: "Vacaciones aprobadas",
            },
          });
        } catch {
          // Ignore if record already exists for that date
        }
      }

      current.setDate(current.getDate() + 1);
    }

    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        empresaId: session.user.empresaId,
        accion: "APROBAR_VACACION",
        recursoId: id,
        detalles: {
          trabajadorId: vacacion.trabajadorId,
          diasHabiles: vacacion.diasHabiles,
        },
      },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("Error al aprobar vacación:", error);
    return NextResponse.json(
      { success: false, error: "Error al aprobar solicitud" },
      { status: 500 }
    );
  }
}
