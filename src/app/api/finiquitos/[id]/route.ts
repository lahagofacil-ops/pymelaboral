import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";

export async function GET(
  request: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.empresaId) {
      return NextResponse.json(
        { success: false, error: "No autorizado" },
        { status: 401 }
      );
    }

    const { id } = await props.params;

    const finiquito = await prisma.finiquito.findFirst({
      where: { id, empresaId: session.user.empresaId },
      include: {
        trabajador: {
          select: {
            id: true,
            nombre: true,
            apellidoPaterno: true,
            apellidoMaterno: true,
            rut: true,
            fechaIngreso: true,
          },
        },
        empresa: {
          select: {
            razonSocial: true,
            rut: true,
            direccion: true,
            comuna: true,
          },
        },
      },
    });

    if (!finiquito) {
      return NextResponse.json(
        { success: false, error: "Finiquito no encontrado" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: finiquito });
  } catch (error) {
    console.error("Error al obtener finiquito:", error);
    return NextResponse.json(
      { success: false, error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
