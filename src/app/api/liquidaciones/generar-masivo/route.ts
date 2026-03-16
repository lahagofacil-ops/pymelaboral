import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";
import { calcularLiquidacion } from "@/lib/legal-engine/calculator";
import type { LiquidacionInput } from "@/lib/legal-engine/calculator-offline";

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
    const { periodo } = body;

    if (!periodo || !/^\d{4}-\d{2}$/.test(periodo)) {
      return NextResponse.json(
        { success: false, error: "Período inválido. Use formato YYYY-MM" },
        { status: 400 }
      );
    }

    const empresaId = session.user.empresaId;

    // Obtener empresa
    const empresa = await prisma.empresa.findUnique({
      where: { id: empresaId },
    });

    if (!empresa) {
      return NextResponse.json(
        { success: false, error: "Empresa no encontrada" },
        { status: 404 }
      );
    }

    // Obtener todos los trabajadores activos con contrato vigente
    const trabajadores = await prisma.trabajador.findMany({
      where: {
        empresaId,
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

    const trabajadoresConContrato = trabajadores.filter(
      (t) => t.contratos.length > 0
    );

    if (trabajadoresConContrato.length === 0) {
      return NextResponse.json(
        { success: false, error: "No hay trabajadores activos con contrato vigente" },
        { status: 400 }
      );
    }

    // Verificar liquidaciones existentes para el período
    const existentes = await prisma.liquidacion.findMany({
      where: { empresaId, periodo },
      select: { trabajadorId: true },
    });
    const idsExistentes = new Set(existentes.map((l) => l.trabajadorId));

    // Calcular fechas del período para asistencia
    const [anio, mes] = periodo.split("-").map(Number);
    const inicioMes = new Date(anio, mes - 1, 1);
    const finMes = new Date(anio, mes, 0);

    const generadas: string[] = [];
    const errores: { trabajadorId: string; nombre: string; error: string }[] = [];
    const omitidas: string[] = [];

    for (const trabajador of trabajadoresConContrato) {
      // Saltar si ya tiene liquidación
      if (idsExistentes.has(trabajador.id)) {
        omitidas.push(
          `${trabajador.nombre} ${trabajador.apellidoPaterno} — ya tiene liquidación`
        );
        continue;
      }

      try {
        const contrato = trabajador.contratos[0];

        // Obtener horas extra del período
        const asistencias = await prisma.asistencia.findMany({
          where: {
            trabajadorId: trabajador.id,
            fecha: { gte: inicioMes, lte: finMes },
          },
        });
        const horasExtraMes = asistencias.reduce(
          (sum, a) => sum + Number(a.horasExtra),
          0
        );

        const input: LiquidacionInput = {
          sueldoBase: Number(contrato.sueldoBase),
          gratificacion: contrato.gratificacion,
          sistemaGratificacion: (empresa.sistemaGratificacion || "ART50") as "ART50" | "ART47",
          horasExtra: horasExtraMes,
          horasSemanales: contrato.horasSemanales,
          bonos: 0,
          otrosHaberes: 0,
          afp: trabajador.afp,
          salud: trabajador.salud,
          tasaSalud: Number(trabajador.tasaSalud),
          tipoContrato: contrato.tipo as "INDEFINIDO" | "PLAZO_FIJO" | "OBRA_FAENA" | "PART_TIME",
          tasaMutual: Number(empresa.tasaMutual),
        };

        const resultado = await calcularLiquidacion(input);

        await prisma.liquidacion.create({
          data: {
            empresaId,
            trabajadorId: trabajador.id,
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
        });

        generadas.push(`${trabajador.nombre} ${trabajador.apellidoPaterno}`);
      } catch (err) {
        errores.push({
          trabajadorId: trabajador.id,
          nombre: `${trabajador.nombre} ${trabajador.apellidoPaterno}`,
          error: err instanceof Error ? err.message : "Error desconocido",
        });
      }
    }

    // Audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        empresaId,
        accion: "GENERAR_LIQUIDACIONES_MASIVO",
        recursoId: periodo,
        detalles: {
          generadas: generadas.length,
          errores: errores.length,
          omitidas: omitidas.length,
          total: trabajadoresConContrato.length,
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        generadas: generadas.length,
        errores,
        omitidas: omitidas.length,
        total: trabajadoresConContrato.length,
        detalleGeneradas: generadas,
        detalleOmitidas: omitidas,
      },
    });
  } catch (error) {
    console.error("Error en generación masiva:", error);
    return NextResponse.json(
      { success: false, error: "Error en generación masiva de liquidaciones" },
      { status: 500 }
    );
  }
}
