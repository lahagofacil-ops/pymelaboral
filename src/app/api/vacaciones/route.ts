import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";
import { calcularDiasHabiles } from "@/lib/legal-engine/attendance";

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
    const estado = searchParams.get("estado");
    const trabajadorId = searchParams.get("trabajadorId");

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: any = { empresaId: session.user.empresaId };
    if (estado) where.estado = estado;
    if (trabajadorId) where.trabajadorId = trabajadorId;

    // WORKER: solo puede ver sus propias vacaciones
    if (session.user.role === "WORKER") {
      if (!session.user.trabajadorId) {
        return NextResponse.json({ success: true, data: [] });
      }
      where.trabajadorId = session.user.trabajadorId;
    }

    const vacaciones = await prisma.vacacion.findMany({
      where,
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

    return NextResponse.json({ success: true, data: vacaciones });
  } catch (error) {
    console.error("Error al obtener vacaciones:", error);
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
    let { trabajadorId } = body;
    const { fechaDesde, fechaHasta, observacion } = body;

    // WORKER: solo puede solicitar vacaciones para sí mismo
    if (session.user.role === "WORKER") {
      if (!session.user.trabajadorId) {
        return NextResponse.json(
          { success: false, error: "No estás vinculado a un trabajador" },
          { status: 403 }
        );
      }
      trabajadorId = session.user.trabajadorId;
    }

    if (!trabajadorId || !fechaDesde || !fechaHasta) {
      return NextResponse.json(
        { success: false, error: "Campos requeridos: trabajadorId, fechaDesde, fechaHasta" },
        { status: 400 }
      );
    }

    // Verify worker
    const trabajador = await prisma.trabajador.findFirst({
      where: {
        id: trabajadorId,
        empresaId: session.user.empresaId,
        estado: { not: "DESVINCULADO" },
      },
    });

    if (!trabajador) {
      return NextResponse.json(
        { success: false, error: "Trabajador no encontrado" },
        { status: 404 }
      );
    }

    // Check no pending request
    const pendiente = await prisma.vacacion.findFirst({
      where: {
        trabajadorId,
        empresaId: session.user.empresaId,
        estado: "PENDIENTE",
      },
    });

    if (pendiente) {
      return NextResponse.json(
        { success: false, error: "Ya existe una solicitud de vacaciones pendiente" },
        { status: 409 }
      );
    }

    // Calculate business days
    const desde = new Date(fechaDesde);
    const hasta = new Date(fechaHasta);

    const feriados = await prisma.feriado.findMany({
      where: { fecha: { gte: desde, lte: hasta } },
    });
    const feriadoFechas = feriados.map((f) => new Date(f.fecha));

    const diasHabiles = calcularDiasHabiles(desde, hasta, feriadoFechas);

    const vacacion = await prisma.vacacion.create({
      data: {
        empresaId: session.user.empresaId,
        trabajadorId,
        fechaDesde: desde,
        fechaHasta: hasta,
        diasHabiles,
        observacion: observacion || null,
      },
      include: { trabajador: true },
    });

    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        empresaId: session.user.empresaId,
        accion: "SOLICITAR_VACACION",
        recursoId: vacacion.id,
        detalles: { trabajadorId, fechaDesde, fechaHasta, diasHabiles },
      },
    });

    return NextResponse.json({ success: true, data: vacacion }, { status: 201 });
  } catch (error) {
    console.error("Error al crear vacación:", error);
    return NextResponse.json(
      { success: false, error: "Error al crear solicitud" },
      { status: 500 }
    );
  }
}
