import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.empresaId) {
      return NextResponse.json(
        { success: false, error: "No autorizado" },
        { status: 401 }
      );
    }

    const documentos = await prisma.documento.findMany({
      where: {
        empresaId: session.user.empresaId,
        trabajadorId: null, // Solo documentos de empresa, no de trabajadores
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        tipo: true,
        nombre: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ success: true, data: documentos });
  } catch (error) {
    console.error("Error al obtener documentos:", error);
    return NextResponse.json(
      { success: false, error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
