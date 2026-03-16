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

    const empresa = await prisma.empresa.findUnique({
      where: { id: session.user.empresaId },
    });

    if (!empresa) {
      return NextResponse.json(
        { success: false, error: "Empresa no encontrada" },
        { status: 404 }
      );
    }

    // Generate protocol data
    const protocolo = {
      empresa: {
        razonSocial: empresa.razonSocial,
        rut: empresa.rut,
        direccion: empresa.direccion,
        comuna: empresa.comuna,
      },
      fechaGeneracion: new Date().toISOString(),
      canalDenuncia: `/denuncia/${empresa.id}`,
    };

    // Save as document
    try {
      await prisma.documento.create({
        data: {
          empresaId: session.user.empresaId,
          tipo: "PROTOCOLO_KARIN",
          nombre: `Protocolo Ley Karin - ${new Date().toISOString().split("T")[0]}`,
          url: `protocolo-karin-${empresa.id}`,
        },
      });
    } catch {
      // If document already exists, that's fine
    }

    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        empresaId: session.user.empresaId,
        accion: "GENERAR_PROTOCOLO_KARIN",
        detalles: { fecha: new Date().toISOString() },
      },
    });

    return NextResponse.json({ success: true, data: protocolo }, { status: 201 });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json(
      { success: false, error: "Error al generar protocolo" },
      { status: 500 }
    );
  }
}
