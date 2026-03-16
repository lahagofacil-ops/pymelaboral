import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";
import { calcularVacaciones } from "@/lib/legal-engine/vacation";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.empresaId || session.user.role !== "WORKER") {
      return NextResponse.json(
        { success: false, error: "No autorizado" },
        { status: 401 }
      );
    }

    const trabajadorId = session.user.trabajadorId;
    if (!trabajadorId) {
      return NextResponse.json(
        { success: false, error: "No vinculado a un trabajador" },
        { status: 403 }
      );
    }

    const now = new Date();
    const mesActual = `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, "0")}`;

    // Get worker data
    const trabajador = await prisma.trabajador.findUnique({
      where: { id: trabajadorId },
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

    const contrato = trabajador.contratos[0];

    // Get latest liquidación
    const ultimaLiquidacion = await prisma.liquidacion.findFirst({
      where: { trabajadorId },
      orderBy: { periodo: "desc" },
    });

    // Calculate vacation balance
    const vacacionesTomadas = await prisma.vacacion.findMany({
      where: { trabajadorId, estado: "APROBADA" },
    });
    const vacInfo = calcularVacaciones(
      new Date(trabajador.fechaIngreso),
      vacacionesTomadas.map((v) => ({
        fechaDesde: new Date(v.fechaDesde),
        fechaHasta: new Date(v.fechaHasta),
        diasHabiles: v.diasHabiles,
        estado: v.estado,
      }))
    );

    // Get attendance for current month
    const [anio, mes] = mesActual.split("-").map(Number);
    const inicioMes = new Date(anio, mes - 1, 1);
    const finMes = new Date(anio, mes, 0);

    const asistenciaMes = await prisma.asistencia.findMany({
      where: {
        trabajadorId,
        fecha: { gte: inicioMes, lte: finMes },
      },
    });

    const diasTrabajados = asistenciaMes.filter((a) => a.entrada && a.salida).length;
    const horasExtraMes = asistenciaMes.reduce(
      (sum, a) => sum + Number(a.horasExtra ?? 0),
      0
    );

    // Vacaciones pendientes
    const vacPendientes = await prisma.vacacion.count({
      where: { trabajadorId, estado: "PENDIENTE" },
    });

    // Próximos feriados
    const feriados = await prisma.feriado.findMany({
      where: {
        fecha: {
          gte: now,
          lte: new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000),
        },
      },
      orderBy: { fecha: "asc" },
      take: 5,
    });

    return NextResponse.json({
      success: true,
      data: {
        trabajador: {
          nombre: `${trabajador.nombre} ${trabajador.apellidoPaterno}`,
          cargo: contrato?.cargo || "Sin contrato",
          fechaIngreso: trabajador.fechaIngreso.toISOString(),
          sueldoBase: contrato ? Number(contrato.sueldoBase) : 0,
        },
        ultimaLiquidacion: ultimaLiquidacion
          ? {
              periodo: ultimaLiquidacion.periodo,
              liquido: Number(ultimaLiquidacion.liquido),
            }
          : null,
        vacaciones: {
          diasPendientes: vacInfo.diasPendientes,
          diasTotalesAnuales: vacInfo.diasTotalesAnuales,
          esProporcional: vacInfo.esProporcional,
          diasProporcionales: vacInfo.diasProporcionales ?? 0,
          solicitudesPendientes: vacPendientes,
        },
        asistenciaMes: {
          diasTrabajados,
          horasExtra: Math.round(horasExtraMes * 100) / 100,
        },
        feriados: feriados.map((f) => ({
          fecha: f.fecha.toISOString(),
          nombre: f.nombre,
          irrenunciable: f.irrenunciable,
        })),
      },
    });
  } catch (error) {
    console.error("Error al obtener dashboard worker:", error);
    return NextResponse.json(
      { success: false, error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
