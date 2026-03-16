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
    const trabajadorId = searchParams.get("trabajadorId");

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: any = { empresaId: session.user.empresaId };
    if (trabajadorId) where.trabajadorId = trabajadorId;

    // WORKER: solo puede ver sus propios permisos
    if (session.user.role === "WORKER") {
      if (!session.user.trabajadorId) {
        return NextResponse.json({ success: true, data: [] });
      }
      where.trabajadorId = session.user.trabajadorId;
    }

    const permisos = await prisma.permiso.findMany({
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

    return NextResponse.json({ success: true, data: permisos });
  } catch (error) {
    console.error("Error al obtener permisos:", error);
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
    const { trabajadorId, tipo, fecha, dias, conGoce, observacion } = body;

    if (!trabajadorId || !tipo || !fecha) {
      return NextResponse.json(
        { success: false, error: "Campos requeridos: trabajadorId, tipo, fecha" },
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

    const permiso = await prisma.permiso.create({
      data: {
        empresaId: session.user.empresaId,
        trabajadorId,
        tipo,
        fecha: new Date(fecha),
        dias: dias || 1,
        conGoce: conGoce !== undefined ? conGoce : true,
        observacion: observacion || null,
      },
      include: { trabajador: true },
    });

    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        empresaId: session.user.empresaId,
        accion: "CREAR_PERMISO",
        recursoId: permiso.id,
        detalles: { trabajadorId, tipo, dias, conGoce },
      },
    });

    return NextResponse.json({ success: true, data: permiso }, { status: 201 });
  } catch (error) {
    console.error("Error al crear permiso:", error);
    return NextResponse.json(
      { success: false, error: "Error al crear permiso" },
      { status: 500 }
    );
  }
}
