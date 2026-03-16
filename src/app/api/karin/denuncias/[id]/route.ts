import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";

export async function PUT(
  request: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.empresaId || !session?.user?.id) {
      return NextResponse.json(
        { success: false, error: "No autorizado" },
        { status: 401 }
      );
    }

    const { id } = await props.params;
    const body = await request.json();
    const { estado, medidasResguardo, resultado } = body;

    const denuncia = await prisma.denunciaKarin.findFirst({
      where: { id, empresaId: session.user.empresaId },
    });

    if (!denuncia) {
      return NextResponse.json(
        { success: false, error: "Denuncia no encontrada" },
        { status: 404 }
      );
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const updateData: any = {};
    if (estado) updateData.estado = estado;
    if (medidasResguardo) updateData.medidasResguardo = medidasResguardo;
    if (resultado) updateData.resultado = resultado;

    const updated = await prisma.denunciaKarin.update({
      where: { id },
      data: updateData,
    });

    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        empresaId: session.user.empresaId,
        accion: "ACTUALIZAR_DENUNCIA_KARIN",
        recursoId: id,
        detalles: { estado, cambios: Object.keys(updateData) },
      },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json(
      { success: false, error: "Error al actualizar" },
      { status: 500 }
    );
  }
}
