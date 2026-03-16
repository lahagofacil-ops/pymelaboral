import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";
import { calcularFiniquito, type CausalTermino, DESCRIPCIONES_CAUSALES } from "@/lib/legal-engine/termination";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.empresaId) {
      return NextResponse.json(
        { success: false, error: "No autorizado" },
        { status: 401 }
      );
    }

    const finiquitos = await prisma.finiquito.findMany({
      where: { empresaId: session.user.empresaId },
      include: {
        trabajador: {
          select: {
            id: true,
            nombre: true,
            apellidoPaterno: true,
            rut: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ success: true, data: finiquitos });
  } catch (error) {
    console.error("Error al obtener finiquitos:", error);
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
    const { trabajadorId, causal, fechaTermino, fechaAviso, hechos } = body;

    if (!trabajadorId || !causal || !fechaTermino) {
      return NextResponse.json(
        { success: false, error: "trabajadorId, causal y fechaTermino son requeridos" },
        { status: 400 }
      );
    }

    // Get worker with contract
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
        vacaciones: true,
      },
    });

    if (!trabajador) {
      return NextResponse.json(
        { success: false, error: "Trabajador no encontrado o ya desvinculado" },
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

    // Get empresa
    const empresa = await prisma.empresa.findUnique({
      where: { id: session.user.empresaId },
    });

    // Calculate
    const resultado = calcularFiniquito({
      trabajadorId,
      causal: causal as CausalTermino,
      fechaTermino: new Date(fechaTermino),
      fechaAviso: fechaAviso ? new Date(fechaAviso) : undefined,
      fechaIngreso: new Date(trabajador.fechaIngreso),
      ultimaRemuneracion: Number(contrato.sueldoBase),
      gratificacion: contrato.gratificacion,
      sistemaGratificacion: (empresa?.sistemaGratificacion || "ART50") as "ART50" | "ART47",
      vacacionesTomadas: trabajador.vacaciones.map((v) => ({
        fechaDesde: new Date(v.fechaDesde),
        fechaHasta: new Date(v.fechaHasta),
        diasHabiles: v.diasHabiles,
        estado: v.estado,
      })),
    });

    // Update worker status
    await prisma.trabajador.update({
      where: { id: trabajadorId },
      data: {
        estado: "DESVINCULADO",
        fechaTermino: new Date(fechaTermino),
      },
    });

    // Terminate contract
    await prisma.contrato.update({
      where: { id: contrato.id },
      data: {
        estado: "TERMINADO",
        fechaTermino: new Date(fechaTermino),
      },
    });

    // Create finiquito record
    const finiquito = await prisma.finiquito.create({
      data: {
        empresaId: session.user.empresaId,
        trabajadorId,
        causal: causal as CausalTermino,
        fechaTermino: new Date(fechaTermino),
        fechaAviso: fechaAviso ? new Date(fechaAviso) : null,
        indemnizacionAnos: resultado.indemnizacionAnos,
        indemnizacionAviso: resultado.indemnizacionAviso,
        vacacionesProp: resultado.vacacionesProporcionales,
        remuneracionesPend: resultado.remuneracionesPendientes,
        gratificacionProp: resultado.gratificacionProporcional,
        total: resultado.total,
        estado: "CALCULADO",
        detalleCalculo: resultado.detalleCalculo as object,
      },
      include: { trabajador: true },
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        empresaId: session.user.empresaId,
        accion: "CREAR_FINIQUITO",
        recursoId: finiquito.id,
        detalles: {
          trabajadorId,
          causal,
          total: resultado.total,
          hechos: hechos || null,
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: { finiquito, resultado },
    }, { status: 201 });
  } catch (error) {
    console.error("Error al crear finiquito:", error);
    return NextResponse.json(
      { success: false, error: "Error al crear finiquito" },
      { status: 500 }
    );
  }
}
