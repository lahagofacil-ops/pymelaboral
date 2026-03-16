import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";
import { calcularHorasDia } from "@/lib/legal-engine/attendance";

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
    const { entrada, salida, motivo } = body;

    if (!motivo || motivo.trim().length < 5) {
      return NextResponse.json(
        { success: false, error: "Debe indicar el motivo de la corrección (mínimo 5 caracteres)" },
        { status: 400 }
      );
    }

    const registro = await prisma.asistencia.findFirst({
      where: { id, empresaId: session.user.empresaId },
      include: {
        trabajador: {
          include: {
            contratos: {
              where: { estado: "VIGENTE" },
              orderBy: { fechaInicio: "desc" },
              take: 1,
            },
          },
        },
      },
    });

    if (!registro) {
      return NextResponse.json(
        { success: false, error: "Registro no encontrado" },
        { status: 404 }
      );
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const updateData: any = {};

    if (entrada) updateData.entrada = new Date(entrada);
    if (salida) updateData.salida = new Date(salida);

    // Recalcular horas si ambas están presentes
    const newEntrada = entrada ? new Date(entrada) : registro.entrada;
    const newSalida = salida ? new Date(salida) : registro.salida;

    if (newEntrada && newSalida) {
      const contrato = registro.trabajador.contratos[0];
      const horasSemanales = contrato?.horasSemanales ?? 42;
      const distribucionDias = contrato?.distribucionDias ?? 5;
      const horasDiarias = horasSemanales / distribucionDias;

      const calculo = calcularHorasDia(newEntrada, newSalida, horasDiarias, 30);
      updateData.horasOrdinarias = calculo.horasOrdinarias;
      updateData.horasExtra = calculo.horasExtra;
    }

    updateData.observacion = `Corregido: ${motivo}`;

    const updated = await prisma.asistencia.update({
      where: { id },
      data: updateData,
    });

    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        empresaId: session.user.empresaId,
        accion: "CORREGIR_ASISTENCIA",
        recursoId: id,
        detalles: {
          motivo,
          cambios: body,
          anterior: {
            entrada: registro.entrada,
            salida: registro.salida,
          },
        },
      },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("Error al corregir asistencia:", error);
    return NextResponse.json(
      { success: false, error: "Error al corregir registro" },
      { status: 500 }
    );
  }
}
