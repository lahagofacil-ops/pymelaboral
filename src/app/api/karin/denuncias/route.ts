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

    const denuncias = await prisma.denunciaKarin.findMany({
      where: { empresaId: session.user.empresaId },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ success: true, data: denuncias });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json(
      { success: false, error: "Error interno" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { empresaId, tipoAcoso, descripcion, anonima, nombre, rut, email } = body;

    if (!empresaId || !tipoAcoso || !descripcion) {
      return NextResponse.json(
        { success: false, error: "Campos requeridos: empresaId, tipoAcoso, descripcion" },
        { status: 400 }
      );
    }

    // Verify empresa exists
    const empresa = await prisma.empresa.findUnique({
      where: { id: empresaId },
    });

    if (!empresa) {
      return NextResponse.json(
        { success: false, error: "Empresa no encontrada" },
        { status: 404 }
      );
    }

    // Count existing denuncias for sequential number
    const count = await prisma.denunciaKarin.count({
      where: { empresaId },
    });

    const denuncia = await prisma.denunciaKarin.create({
      data: {
        empresaId,
        tipoAcoso,
        descripcion,
        anonima: anonima ?? false,
      },
    });

    // Audit log (without revealing identity if anonymous)
    await prisma.auditLog.create({
      data: {
        empresaId,
        accion: "DENUNCIA_KARIN",
        recursoId: denuncia.id,
        detalles: {
          tipoAcoso,
          anonima: anonima ?? false,
          numero: `DK-${new Date().getFullYear()}-${String(count + 1).padStart(3, "0")}`,
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        id: denuncia.id,
        numero: `DK-${new Date().getFullYear()}-${String(count + 1).padStart(3, "0")}`,
        fecha: denuncia.fecha,
      },
    }, { status: 201 });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json(
      { success: false, error: "Error al registrar denuncia" },
      { status: 500 }
    );
  }
}
