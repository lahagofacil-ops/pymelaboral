import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";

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

    if (!periodo) {
      return NextResponse.json(
        { success: false, error: "Período es requerido" },
        { status: 400 }
      );
    }

    const empresaId = session.user.empresaId;

    const cotizaciones = await prisma.cotizacion.findMany({
      where: { empresaId, periodo },
      include: {
        trabajador: {
          select: {
            rut: true,
            nombre: true,
            apellidoPaterno: true,
            afp: true,
            salud: true,
          },
        },
      },
    });

    const totalAPagar = cotizaciones.reduce((sum, c) => {
      return (
        sum +
        Number(c.afpTrabajador) +
        Number(c.comisionAfp) +
        Number(c.salud) +
        Number(c.cesantiaTrab) +
        Number(c.cesantiaEmp) +
        Number(c.sis) +
        Number(c.mutual) +
        Number(c.aporteReforma)
      );
    }, 0);

    const todasPagadas = cotizaciones.length > 0 && cotizaciones.every(
      (c) => c.estadoPrevired === "PAGADA"
    );
    const algunaPendiente = cotizaciones.some(
      (c) => c.estadoPrevired === "PENDIENTE" || c.estadoPrevired === "ATRASADA"
    );

    // Calcular fecha límite (día 10 del mes siguiente al período)
    const [anio, mes] = periodo.split("-").map(Number);
    const fechaLimite = new Date(anio, mes, 10); // mes is 0-indexed so mes (from periodo) gives next month
    const now = new Date();
    const diasRestantes = Math.ceil(
      (fechaLimite.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
    );

    let estado: "pagada" | "pendiente" | "atrasada" = "pendiente";
    if (todasPagadas) estado = "pagada";
    else if (diasRestantes < 0 && algunaPendiente) estado = "atrasada";

    // Multa estimada: 0.5 UF por trabajador si atrasada
    const ufValue = 38700;
    const multaEstimada = estado === "atrasada"
      ? Math.round(0.5 * ufValue * cotizaciones.filter(
          (c) => c.estadoPrevired !== "PAGADA"
        ).length)
      : 0;

    return NextResponse.json({
      success: true,
      data: {
        periodo,
        totalAPagar: Math.round(totalAPagar),
        trabajadores: cotizaciones.length,
        estado,
        fechaLimite: fechaLimite.toISOString(),
        diasRestantes,
        multaEstimada,
        cotizaciones: cotizaciones.map((c) => ({
          id: c.id,
          trabajador: c.trabajador,
          afpTrabajador: Number(c.afpTrabajador),
          comisionAfp: Number(c.comisionAfp),
          salud: Number(c.salud),
          cesantiaTrab: Number(c.cesantiaTrab),
          cesantiaEmp: Number(c.cesantiaEmp),
          sis: Number(c.sis),
          mutual: Number(c.mutual),
          aporteReforma: Number(c.aporteReforma),
          total:
            Number(c.afpTrabajador) +
            Number(c.comisionAfp) +
            Number(c.salud) +
            Number(c.cesantiaTrab) +
            Number(c.cesantiaEmp) +
            Number(c.sis) +
            Number(c.mutual) +
            Number(c.aporteReforma),
          estadoPrevired: c.estadoPrevired,
          fechaPago: c.fechaPago,
        })),
      },
    });
  } catch (error) {
    console.error("Error al obtener resumen de cotizaciones:", error);
    return NextResponse.json(
      { success: false, error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
