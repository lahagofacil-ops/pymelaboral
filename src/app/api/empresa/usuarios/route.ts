import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";
import bcrypt from "bcryptjs";
import { invitarUsuarioSchema } from "@/lib/validations/empresa";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.empresaId) {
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

    const usuarios = await prisma.user.findMany({
      where: { empresaId: session.user.empresaId },
      select: {
        id: true,
        email: true,
        nombre: true,
        role: true,
        activo: true,
        trabajadorId: true,
        createdAt: true,
      },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json({ success: true, data: usuarios });
  } catch (error) {
    console.error("Error al obtener usuarios:", error);
    return NextResponse.json(
      { success: false, error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.empresaId || !session?.user?.id) {
      return NextResponse.json(
        { success: false, error: "No autorizado" },
        { status: 401 }
      );
    }

    // Solo OWNER puede invitar usuarios
    if (session.user.role !== "OWNER") {
      return NextResponse.json(
        { success: false, error: "Solo el dueño puede invitar usuarios" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const parsed = invitarUsuarioSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Datos inválidos", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { email, nombre, role, trabajadorId } = parsed.data;

    // Verificar email no existe
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { success: false, error: "Ya existe un usuario con este email" },
        { status: 400 }
      );
    }

    // Si es WORKER y tiene trabajadorId, verificar que el trabajador pertenece a la empresa
    if (role === "WORKER" && trabajadorId) {
      const trabajador = await prisma.trabajador.findFirst({
        where: { id: trabajadorId, empresaId: session.user.empresaId },
      });
      if (!trabajador) {
        return NextResponse.json(
          { success: false, error: "Trabajador no encontrado en esta empresa" },
          { status: 400 }
        );
      }
    }

    // Generar contraseña temporal
    const tempPassword = `Pyme${Math.random().toString(36).slice(2, 8)}!`;
    const passwordHash = await bcrypt.hash(tempPassword, 10);

    const usuario = await prisma.user.create({
      data: {
        email,
        nombre,
        passwordHash,
        role: role as "ADMIN" | "WORKER",
        empresaId: session.user.empresaId,
        trabajadorId: role === "WORKER" ? trabajadorId : undefined,
      },
      select: {
        id: true,
        email: true,
        nombre: true,
        role: true,
        activo: true,
        trabajadorId: true,
      },
    });

    // TODO: Enviar email de invitación (por ahora console.log)
    console.log(`[INVITACIÓN] Email: ${email}, Contraseña temporal: ${tempPassword}`);

    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        empresaId: session.user.empresaId,
        accion: "INVITAR_USUARIO",
        recursoId: usuario.id,
        detalles: { email, role, trabajadorId },
      },
    });

    return NextResponse.json({
      success: true,
      data: { ...usuario, tempPassword },
    });
  } catch (error) {
    console.error("Error al invitar usuario:", error);
    return NextResponse.json(
      { success: false, error: "Error al invitar usuario" },
      { status: 500 }
    );
  }
}
