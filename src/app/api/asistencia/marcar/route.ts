import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";
import { calcularHorasDia } from "@/lib/legal-engine/attendance";

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.empresaId || !session?.user?.id) {
      return NextResponse.json(
        { success: false, error: "No autorizado" },
        { status: 401 }
      );
    }

    const body = await request.json();
    let { trabajadorId } = body;
    const { tipo } = body;

    // WORKER: solo puede marcar su propia asistencia
    if (session.user.role === "WORKER") {
      if (!session.user.trabajadorId) {
        return NextResponse.json(
          { success: false, error: "No estás vinculado a un trabajador" },
          { status: 403 }
        );
      }
      trabajadorId = session.user.trabajadorId;
    }

    if (!trabajadorId || !tipo) {
      return NextResponse.json(
        { success: false, error: "trabajadorId y tipo son requeridos" },
        { status: 400 }
      );
    }

    if (tipo !== "ENTRADA" && tipo !== "SALIDA") {
      return NextResponse.json(
        { success: false, error: "tipo debe ser ENTRADA o SALIDA" },
        { status: 400 }
      );
    }

    // Verificar que el trabajador pertenece a la empresa
    const trabajador = await prisma.trabajador.findFirst({
      where: {
        id: trabajadorId,
        empresaId: session.user.empresaId,
        estado: { not: "DESVINCULADO" },
      },
      include: {
        contratos: {
          where: { estado: "VIGENTE" },
          orderBy: { fechaInicio: "desc" },
          take: 1,
        },
      },
    });

    if (!trabajador) {
      return NextResponse.json(
        { success: false, error: "Trabajador no encontrado" },
        { status: 404 }
      );
    }

    const ahora = new Date();
    const hoy = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());

    // Buscar registro de hoy
    const registroHoy = await prisma.asistencia.findUnique({
      where: {
        trabajadorId_fecha: {
          trabajadorId,
          fecha: hoy,
        },
      },
    });

    if (tipo === "ENTRADA") {
      if (registroHoy && registroHoy.entrada) {
        return NextResponse.json(
          { success: false, error: "Ya se registró la entrada de hoy" },
          { status: 409 }
        );
      }

      const registro = await prisma.asistencia.create({
        data: {
          empresaId: session.user.empresaId,
          trabajadorId,
          fecha: hoy,
          entrada: ahora,
          tipoDia: "LABORAL",
        },
      });

      await prisma.auditLog.create({
        data: {
          userId: session.user.id,
          empresaId: session.user.empresaId,
          accion: "MARCAR_ENTRADA",
          recursoId: registro.id,
          detalles: { trabajadorId, hora: ahora.toISOString() },
        },
      });

      return NextResponse.json({ success: true, data: registro }, { status: 201 });
    }

    // tipo === "SALIDA"
    if (!registroHoy || !registroHoy.entrada) {
      return NextResponse.json(
        { success: false, error: "No hay entrada registrada para hoy" },
        { status: 400 }
      );
    }

    if (registroHoy.salida) {
      return NextResponse.json(
        { success: false, error: "Ya se registró la jornada completa de hoy" },
        { status: 409 }
      );
    }

    // Calcular horas
    const contrato = trabajador.contratos[0];
    const horasSemanales = contrato?.horasSemanales ?? 42;
    const distribucionDias = contrato?.distribucionDias ?? 5;
    const horasDiarias = horasSemanales / distribucionDias;

    const calculo = calcularHorasDia(
      new Date(registroHoy.entrada),
      ahora,
      horasDiarias,
      30 // 30 minutos colación
    );

    const registro = await prisma.asistencia.update({
      where: { id: registroHoy.id },
      data: {
        salida: ahora,
        horasOrdinarias: calculo.horasOrdinarias,
        horasExtra: calculo.horasExtra,
        observacion: calculo.alerta || null,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        empresaId: session.user.empresaId,
        accion: "MARCAR_SALIDA",
        recursoId: registro.id,
        detalles: {
          trabajadorId,
          hora: ahora.toISOString(),
          horasOrdinarias: calculo.horasOrdinarias,
          horasExtra: calculo.horasExtra,
        },
      },
    });

    return NextResponse.json({ success: true, data: registro });
  } catch (error) {
    console.error("Error al marcar asistencia:", error);
    return NextResponse.json(
      { success: false, error: "Error al marcar asistencia" },
      { status: 500 }
    );
  }
}
