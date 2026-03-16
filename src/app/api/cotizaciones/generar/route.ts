import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";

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
        { success: false, error: "Período inválido" },
        { status: 400 }
      );
    }

    const empresaId = session.user.empresaId;

    // Obtener liquidaciones aprobadas o pagadas para el período
    const liquidaciones = await prisma.liquidacion.findMany({
      where: {
        empresaId,
        periodo,
        estado: { in: ["APROBADA", "PAGADA"] },
      },
      include: {
        trabajador: true,
        cotizacion: true,
      },
    });

    if (liquidaciones.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error:
            "No hay liquidaciones aprobadas para este período. Primero genera y aprueba las liquidaciones.",
        },
        { status: 400 }
      );
    }

    let generadas = 0;
    let omitidas = 0;
    const errores: string[] = [];

    for (const liq of liquidaciones) {
      // Saltar si ya tiene cotización
      if (liq.cotizacion) {
        omitidas++;
        continue;
      }

      try {
        await prisma.cotizacion.create({
          data: {
            empresaId,
            trabajadorId: liq.trabajadorId,
            liquidacionId: liq.id,
            periodo,
            rentaImponible: liq.totalHaberes,
            afpTrabajador: liq.afp,
            comisionAfp: liq.comisionAfp,
            salud: liq.salud,
            cesantiaTrab: liq.cesantiaTrab,
            cesantiaEmp: liq.cesantiaEmp,
            sis: liq.sis,
            mutual: liq.mutual,
            aporteReforma: liq.aporteReforma,
            estadoPrevired: "PENDIENTE",
          },
        });
        generadas++;
      } catch (err) {
        errores.push(
          `${liq.trabajador.nombre} ${liq.trabajador.apellidoPaterno}: ${err instanceof Error ? err.message : "Error"}`
        );
      }
    }

    // Audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        empresaId,
        accion: "GENERAR_COTIZACIONES",
        recursoId: periodo,
        detalles: { generadas, omitidas, errores: errores.length },
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        generadas,
        omitidas,
        errores,
        total: liquidaciones.length,
      },
    });
  } catch (error) {
    console.error("Error al generar cotizaciones:", error);
    return NextResponse.json(
      { success: false, error: "Error al generar cotizaciones" },
      { status: 500 }
    );
  }
}
