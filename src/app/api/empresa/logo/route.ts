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

    if (!["OWNER", "ADMIN"].includes(session.user.role)) {
      return NextResponse.json(
        { success: false, error: "No tienes permisos" },
        { status: 403 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("logo") as File | null;

    if (!file) {
      return NextResponse.json(
        { success: false, error: "No se recibió archivo" },
        { status: 400 }
      );
    }

    // Validar tipo
    if (!["image/jpeg", "image/png"].includes(file.type)) {
      return NextResponse.json(
        { success: false, error: "Solo se permiten imágenes JPG y PNG" },
        { status: 400 }
      );
    }

    // Validar tamaño (500KB max)
    if (file.size > 500 * 1024) {
      return NextResponse.json(
        { success: false, error: "El archivo no puede superar los 500KB" },
        { status: 400 }
      );
    }

    // Convertir a base64 data URL
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const base64 = buffer.toString("base64");
    const dataUrl = `data:${file.type};base64,${base64}`;

    await prisma.empresa.update({
      where: { id: session.user.empresaId },
      data: { logoUrl: dataUrl },
    });

    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        empresaId: session.user.empresaId,
        accion: "SUBIR_LOGO",
        detalles: { fileType: file.type, fileSize: file.size },
      },
    });

    return NextResponse.json({ success: true, data: { logoUrl: dataUrl } });
  } catch (error) {
    console.error("Error al subir logo:", error);
    return NextResponse.json(
      { success: false, error: "Error al subir logo" },
      { status: 500 }
    );
  }
}
