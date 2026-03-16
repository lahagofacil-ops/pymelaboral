import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";
import { crearTrabajadorSchema } from "@/lib/validations/worker";
import { limpiarRut, validarRut } from "@/lib/utils/rut";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const session = await auth();
    if (!session?.user?.empresaId) {
      return NextResponse.json(
        { success: false, error: "No autorizado" },
        { status: 401 }
      );
    }

    const { id } = await context.params;

    const trabajador = await prisma.trabajador.findFirst({
      where: {
        id,
        empresaId: session.user.empresaId,
      },
      include: {
        contratos: {
          orderBy: { createdAt: "desc" },
        },
        liquidaciones: {
          orderBy: { createdAt: "desc" },
          take: 12,
        },
        vacaciones: {
          orderBy: { createdAt: "desc" },
        },
        documentos: {
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!trabajador) {
      return NextResponse.json(
        { success: false, error: "Trabajador no encontrado" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: trabajador });
  } catch (error) {
    console.error("Error al obtener trabajador:", error);
    return NextResponse.json(
      { success: false, error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request, context: RouteContext) {
  try {
    const session = await auth();
    if (!session?.user?.empresaId || !session?.user?.id) {
      return NextResponse.json(
        { success: false, error: "No autorizado" },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    const body = await request.json();

    // Verificar que el trabajador pertenece a la empresa
    const existente = await prisma.trabajador.findFirst({
      where: { id, empresaId: session.user.empresaId },
    });

    if (!existente) {
      return NextResponse.json(
        { success: false, error: "Trabajador no encontrado" },
        { status: 404 }
      );
    }

    // Validar datos
    const parsed = crearTrabajadorSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Datos inválidos",
          details: parsed.error.issues.map((i) => ({
            field: i.path.join("."),
            message: i.message,
          })),
        },
        { status: 400 }
      );
    }

    const data = parsed.data;

    if (!validarRut(data.rut)) {
      return NextResponse.json(
        { success: false, error: "RUT inválido" },
        { status: 400 }
      );
    }

    const rutLimpio = limpiarRut(data.rut);

    // Verificar que el RUT no esté duplicado (excluyendo el actual)
    const duplicado = await prisma.trabajador.findFirst({
      where: {
        empresaId: session.user.empresaId,
        rut: rutLimpio,
        NOT: { id },
      },
    });

    if (duplicado) {
      return NextResponse.json(
        { success: false, error: "Ya existe otro trabajador con este RUT" },
        { status: 409 }
      );
    }

    const trabajador = await prisma.trabajador.update({
      where: { id },
      data: {
        rut: rutLimpio,
        nombre: data.nombre,
        apellidoPaterno: data.apellidoPaterno,
        apellidoMaterno: data.apellidoMaterno || null,
        fechaNacimiento: new Date(data.fechaNacimiento),
        nacionalidad: data.nacionalidad,
        sexo: data.sexo,
        estadoCivil: data.estadoCivil || null,
        direccion: data.direccion || null,
        comuna: data.comuna || null,
        telefono: data.telefono || null,
        email: data.email || null,
        afp: data.afp,
        salud: data.salud,
        tasaSalud: data.tasaSalud,
        fechaIngreso: new Date(data.fechaIngreso),
      },
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        empresaId: session.user.empresaId,
        accion: "EDITAR_TRABAJADOR",
        recursoId: id,
        detalles: {
          cambios: body,
          anterior: {
            nombre: existente.nombre,
            apellidoPaterno: existente.apellidoPaterno,
          },
        },
      },
    });

    return NextResponse.json({ success: true, data: trabajador });
  } catch (error) {
    console.error("Error al actualizar trabajador:", error);
    return NextResponse.json(
      { success: false, error: "Error al actualizar trabajador" },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const session = await auth();
    if (!session?.user?.empresaId || !session?.user?.id) {
      return NextResponse.json(
        { success: false, error: "No autorizado" },
        { status: 401 }
      );
    }

    const { id } = await context.params;

    const trabajador = await prisma.trabajador.findFirst({
      where: { id, empresaId: session.user.empresaId },
    });

    if (!trabajador) {
      return NextResponse.json(
        { success: false, error: "Trabajador no encontrado" },
        { status: 404 }
      );
    }

    // Soft delete: cambiar estado a DESVINCULADO
    await prisma.trabajador.update({
      where: { id },
      data: {
        estado: "DESVINCULADO",
        fechaTermino: new Date(),
      },
    });

    // Terminar contratos vigentes
    await prisma.contrato.updateMany({
      where: {
        trabajadorId: id,
        estado: "VIGENTE",
      },
      data: {
        estado: "TERMINADO",
      },
    });

    // Audit log con snapshot
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        empresaId: session.user.empresaId,
        accion: "DESVINCULAR_TRABAJADOR",
        recursoId: id,
        detalles: {
          snapshot: {
            rut: trabajador.rut,
            nombre: `${trabajador.nombre} ${trabajador.apellidoPaterno}`,
            fechaIngreso: trabajador.fechaIngreso,
            afp: trabajador.afp,
            salud: trabajador.salud,
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: { message: "Trabajador desvinculado exitosamente" },
    });
  } catch (error) {
    console.error("Error al desvincular trabajador:", error);
    return NextResponse.json(
      { success: false, error: "Error al desvincular trabajador" },
      { status: 500 }
    );
  }
}
