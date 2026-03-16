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

    // Solo OWNER puede vincular
    if (session.user.role !== "OWNER" && session.user.role !== "SUPER_ADMIN") {
      return NextResponse.json(
        { success: false, error: "Solo el dueño puede vincular usuarios" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { userId, trabajadorId } = body;

    if (!userId || !trabajadorId) {
      return NextResponse.json(
        { success: false, error: "userId y trabajadorId son requeridos" },
        { status: 400 }
      );
    }

    // Verificar que el usuario pertenece a la empresa
    const user = await prisma.user.findFirst({
      where: {
        id: userId,
        empresaId: session.user.empresaId,
      },
    });

    if (!user) {
      return NextResponse.json(
        { success: false, error: "Usuario no encontrado en la empresa" },
        { status: 404 }
      );
    }

    // Verificar que el trabajador pertenece a la empresa
    const trabajador = await prisma.trabajador.findFirst({
      where: {
        id: trabajadorId,
        empresaId: session.user.empresaId,
      },
    });

    if (!trabajador) {
      return NextResponse.json(
        { success: false, error: "Trabajador no encontrado en la empresa" },
        { status: 404 }
      );
    }

    // Verificar que el trabajador no esté ya vinculado a otro usuario
    const yaVinculado = await prisma.user.findFirst({
      where: {
        trabajadorId,
        id: { not: userId },
      },
    });

    if (yaVinculado) {
      return NextResponse.json(
        { success: false, error: "Este trabajador ya está vinculado a otro usuario" },
        { status: 409 }
      );
    }

    // Vincular
    const updated = await prisma.user.update({
      where: { id: userId },
      data: { trabajadorId },
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        empresaId: session.user.empresaId,
        accion: "VINCULAR_USUARIO_TRABAJADOR",
        recursoId: userId,
        detalles: {
          userId,
          trabajadorId,
          trabajadorNombre: `${trabajador.nombre} ${trabajador.apellidoPaterno}`,
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        id: updated.id,
        email: updated.email,
        trabajadorId: updated.trabajadorId,
      },
    });
  } catch (error) {
    console.error("Error al vincular:", error);
    return NextResponse.json(
      { success: false, error: "Error al vincular usuario" },
      { status: 500 }
    );
  }
}
