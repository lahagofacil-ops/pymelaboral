import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";
import { calcularLiquidacion } from "@/lib/legal-engine/calculator";
import type { LiquidacionInput } from "@/lib/legal-engine/calculator-offline";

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
    const trabajadorId = searchParams.get("trabajadorId");

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: any = { empresaId: session.user.empresaId };
    if (periodo) where.periodo = periodo;
    if (trabajadorId) where.trabajadorId = trabajadorId;

    // WORKER: solo puede ver sus propias liquidaciones
    if (session.user.role === "WORKER") {
      if (!session.user.trabajadorId) {
        return NextResponse.json({ success: true, data: [] });
      }
      where.trabajadorId = session.user.trabajadorId;
    }

    const liquidaciones = await prisma.liquidacion.findMany({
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

    return NextResponse.json({ success: true, data: liquidaciones });
  } catch (error) {
    console.error("Error al obtener liquidaciones:", error);
    return NextResponse.json(
      { success: false, error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}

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
    const { trabajadorId, periodo } = body;

    if (!trabajadorId || !periodo) {
      return NextResponse.json(
        { success: false, error: "trabajadorId y periodo son requeridos" },
        { status: 400 }
      );
    }

    // Verificar que no exista liquidación para ese período
    const existente = await prisma.liquidacion.findFirst({
      where: { trabajadorId, periodo, empresaId: session.user.empresaId },
    });
    if (existente) {
      return NextResponse.json(
        { success: false, error: "Ya existe una liquidación para este trabajador en este período" },
        { status: 409 }
      );
    }

    // Obtener trabajador con contrato vigente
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

    const contrato = trabajador.contratos[0];
    if (!contrato) {
      return NextResponse.json(
        { success: false, error: "El trabajador no tiene contrato vigente" },
        { status: 400 }
      );
    }

    // Obtener horas extra del período
    const [anio, mes] = periodo.split("-").map(Number);
    const inicioMes = new Date(anio, mes - 1, 1);
    const finMes = new Date(anio, mes, 0);

    const asistencias = await prisma.asistencia.findMany({
      where: {
        trabajadorId,
        fecha: { gte: inicioMes, lte: finMes },
      },
    });

    const horasExtraMes = asistencias.reduce(
      (sum, a) => sum + Number(a.horasExtra),
      0
    );

    // Obtener empresa para sistema de gratificación y tasa mutual
    const empresa = await prisma.empresa.findUnique({
      where: { id: session.user.empresaId },
    });

    // Preparar input para el motor legal
    const input: LiquidacionInput = {
      sueldoBase: Number(contrato.sueldoBase),
      gratificacion: contrato.gratificacion,
      sistemaGratificacion: (empresa?.sistemaGratificacion || "ART50") as "ART50" | "ART47",
      horasExtra: horasExtraMes,
      horasSemanales: contrato.horasSemanales,
      bonos: body.bonos || 0,
      otrosHaberes: body.otrosHaberes || 0,
      afp: trabajador.afp,
      salud: trabajador.salud,
      tasaSalud: Number(trabajador.tasaSalud),
      tipoContrato: contrato.tipo as "INDEFINIDO" | "PLAZO_FIJO" | "OBRA_FAENA" | "PART_TIME",
      tasaMutual: Number(empresa?.tasaMutual || 0.0095),
    };

    // Calcular liquidación
    const resultado = await calcularLiquidacion(input);

    // Guardar liquidación
    const liquidacion = await prisma.liquidacion.create({
      data: {
        empresaId: session.user.empresaId,
        trabajadorId,
        periodo,
        sueldoBase: resultado.sueldoBase,
        gratificacion: resultado.gratificacion,
        horasExtra: resultado.horasExtra,
        bonos: resultado.bonos,
        otrosHaberes: resultado.otrosHaberes,
        totalHaberes: resultado.totalHaberes,
        afp: resultado.afp,
        comisionAfp: resultado.comisionAfp,
        salud: resultado.salud,
        cesantiaTrab: resultado.cesantiaTrab,
        impuestoRenta: resultado.impuestoRenta,
        otrosDescuentos: resultado.otrosDescuentos,
        totalDescuentos: resultado.totalDescuentos,
        liquido: resultado.liquido,
        sis: resultado.sis,
        cesantiaEmp: resultado.cesantiaEmp,
        mutual: resultado.mutual,
        aporteReforma: resultado.aporteReforma,
        totalCostoEmp: resultado.totalCostoEmp,
        verificado: true,
        estado: "BORRADOR",
        detalleCalculo: resultado.detalle as object,
      },
      include: { trabajador: true },
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        empresaId: session.user.empresaId,
        accion: "CREAR_LIQUIDACION",
        recursoId: liquidacion.id,
        detalles: { periodo, trabajadorId, liquido: resultado.liquido },
      },
    });

    return NextResponse.json({ success: true, data: liquidacion }, { status: 201 });
  } catch (error) {
    console.error("Error al crear liquidación:", error);
    return NextResponse.json(
      { success: false, error: "Error al crear liquidación" },
      { status: 500 }
    );
  }
}
