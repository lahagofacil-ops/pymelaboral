import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";
import { actualizarEmpresaSchema } from "@/lib/validations/empresa";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.empresaId) {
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

    return NextResponse.json({ success: true, data: empresa });
  } catch (error) {
    console.error("Error al obtener empresa:", error);
    return NextResponse.json(
      { success: false, error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.empresaId || !session?.user?.id) {
      return NextResponse.json(
        { success: false, error: "No autorizado" },
        { status: 401 }
      );
    }

    // Solo OWNER y ADMIN pueden modificar
    if (!["OWNER", "ADMIN"].includes(session.user.role)) {
      return NextResponse.json(
        { success: false, error: "No tienes permisos para modificar la empresa" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const parsed = actualizarEmpresaSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Datos inválidos", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const data = parsed.data;

    const empresa = await prisma.empresa.update({
      where: { id: session.user.empresaId },
      data: {
        razonSocial: data.razonSocial,
        nombreFantasia: data.nombreFantasia,
        giro: data.giro,
        direccion: data.direccion,
        comuna: data.comuna,
        region: data.region,
        telefono: data.telefono,
        email: data.email,
        representanteNombre: data.representanteNombre,
        representanteRut: data.representanteRut,
        representanteCargo: data.representanteCargo,
        mutualidad: data.mutualidad,
        tasaMutual: data.tasaMutual,
        sistemaGratificacion: data.sistemaGratificacion,
        colorPrincipal: data.colorPrincipal,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        empresaId: session.user.empresaId,
        accion: "ACTUALIZAR_EMPRESA",
        recursoId: empresa.id,
        detalles: { campos: Object.keys(data) },
      },
    });

    return NextResponse.json({ success: true, data: empresa });
  } catch (error) {
    console.error("Error al actualizar empresa:", error);
    return NextResponse.json(
      { success: false, error: "Error al actualizar empresa" },
      { status: 500 }
    );
  }
}
