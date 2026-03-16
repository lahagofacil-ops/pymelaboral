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

    const permiso = await prisma.permiso.findFirst({
      where: { id, empresaId: session.user.empresaId },
    });

    if (!permiso) {
      return NextResponse.json(
        { success: false, error: "Permiso no encontrado" },
        { status: 404 }
      );
    }

    if (permiso.estado !== "PENDIENTE") {
      return NextResponse.json(
        { success: false, error: "Solo se pueden aprobar permisos pendientes" },
        { status: 400 }
      );
    }

    const updated = await prisma.permiso.update({
      where: { id },
      data: { estado: "APROBADA" },
    });

    // Create attendance records for permission days
    const fechaInicio = new Date(permiso.fecha);
    for (let i = 0; i < permiso.dias; i++) {
      const fecha = new Date(fechaInicio);
      fecha.setDate(fecha.getDate() + i);

      // Skip weekends
      const diaSemana = fecha.getDay();
      if (diaSemana === 0 || diaSemana === 6) {
        continue;
      }

      const fechaDate = new Date(
        fecha.getFullYear(),
        fecha.getMonth(),
        fecha.getDate()
      );

      try {
        await prisma.asistencia.create({
          data: {
            empresaId: session.user.empresaId,
            trabajadorId: permiso.trabajadorId,
            fecha: fechaDate,
            tipoDia: "PERMISO",
            observacion: `Permiso ${permiso.tipo}${permiso.conGoce ? " con goce" : " sin goce"}`,
          },
        });
      } catch {
        // Ignore duplicate
      }
    }

    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        empresaId: session.user.empresaId,
        accion: "APROBAR_PERMISO",
        recursoId: id,
        detalles: {
          trabajadorId: permiso.trabajadorId,
          tipo: permiso.tipo,
          dias: permiso.dias,
        },
      },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("Error al aprobar permiso:", error);
    return NextResponse.json(
      { success: false, error: "Error al aprobar permiso" },
      { status: 500 }
    );
  }
}
