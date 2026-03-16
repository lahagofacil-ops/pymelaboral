import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";

export async function POST() {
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

    const empresa = await prisma.empresa.findUnique({
      where: { id: session.user.empresaId },
    });

    if (!empresa) {
      return NextResponse.json(
        { success: false, error: "Empresa no encontrada" },
        { status: 404 }
      );
    }

    // Verificar datos mínimos
    if (!empresa.razonSocial || !empresa.rut || !empresa.direccion || !empresa.comuna || !empresa.region) {
      return NextResponse.json(
        { success: false, error: "Completa los datos de la empresa en Configuración antes de generar el RIOHS" },
        { status: 400 }
      );
    }

    const totalTrabajadores = await prisma.trabajador.count({
      where: { empresaId: session.user.empresaId, estado: { not: "DESVINCULADO" } },
    });

    // Guardar referencia del documento
    const documento = await prisma.documento.create({
      data: {
        empresaId: session.user.empresaId,
        tipo: "RIOHS",
        nombre: `RIOHS - ${empresa.razonSocial}`,
        url: "pending", // Se genera client-side con jsPDF
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        empresaId: session.user.empresaId,
        accion: "GENERAR_RIOHS",
        recursoId: documento.id,
        detalles: { totalTrabajadores },
      },
    });

    // Return data for client-side PDF generation
    return NextResponse.json({
      success: true,
      data: {
        documentoId: documento.id,
        empresa: {
          razonSocial: empresa.razonSocial,
          rut: empresa.rut,
          giro: empresa.giro || "No especificado",
          direccion: empresa.direccion,
          comuna: empresa.comuna,
          region: empresa.region,
          representante: empresa.representanteNombre || "No especificado",
          representanteRut: empresa.representanteRut || "No especificado",
          mutualidad: empresa.mutualidad || "ACHS",
        },
        config: {
          jornadaHoras: 42,
          distribucionDias: 5,
          sistemaGratificacion: empresa.sistemaGratificacion || "ART50",
        },
        canalDenunciaUrl: `${process.env.NEXT_PUBLIC_APP_URL || "https://pymelaboral.cl"}/denuncia/${empresa.id}`,
        totalTrabajadores,
      },
    });
  } catch (error) {
    console.error("Error al generar RIOHS:", error);
    return NextResponse.json(
      { success: false, error: "Error al generar RIOHS" },
      { status: 500 }
    );
  }
}
