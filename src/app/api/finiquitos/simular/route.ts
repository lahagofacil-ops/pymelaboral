import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";
import { calcularFiniquito, type CausalTermino } from "@/lib/legal-engine/termination";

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
    const trabajadorId = searchParams.get("trabajadorId");
    const causal = searchParams.get("causal") as CausalTermino | null;

    if (!trabajadorId || !causal) {
      return NextResponse.json(
        { success: false, error: "trabajadorId y causal son requeridos" },
        { status: 400 }
      );
    }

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
        { success: false, error: "Trabajador no encontrado" },
        { status: 404 }
      );
    }

    const contrato = trabajador.contratos[0];
    if (!contrato) {
      return NextResponse.json(
        { success: false, error: "Sin contrato vigente" },
        { status: 400 }
      );
    }

    const empresa = await prisma.empresa.findUnique({
      where: { id: session.user.empresaId },
    });

    const hoy = new Date();
    const resultado = calcularFiniquito({
      trabajadorId,
      causal,
      fechaTermino: hoy,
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

    return NextResponse.json({
      success: true,
      data: {
        trabajador: {
          nombre: `${trabajador.nombre} ${trabajador.apellidoPaterno}`,
          rut: trabajador.rut,
          fechaIngreso: trabajador.fechaIngreso,
        },
        resultado,
      },
    });
  } catch (error) {
    console.error("Error al simular finiquito:", error);
    return NextResponse.json(
      { success: false, error: "Error al simular" },
      { status: 500 }
    );
  }
}
