import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import prisma from "@/lib/db";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password, nombre, rut, razonSocial } = body;

    if (!email || !password || !nombre || !rut || !razonSocial) {
      return NextResponse.json(
        { success: false, error: "Todos los campos son requeridos" },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { success: false, error: "La contraseña debe tener al menos 6 caracteres" },
        { status: 400 }
      );
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return NextResponse.json(
        { success: false, error: "Ya existe una cuenta con este email" },
        { status: 400 }
      );
    }

    // Check if empresa RUT already exists
    const cleanRut = rut.replace(/\./g, "").replace(/-/g, "");
    const existingEmpresa = await prisma.empresa.findUnique({
      where: { rut: cleanRut },
    });
    if (existingEmpresa) {
      return NextResponse.json(
        { success: false, error: "Ya existe una empresa registrada con este RUT" },
        { status: 400 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    // Create empresa and user in a transaction
    const result = await prisma.$transaction(async (tx) => {
      const empresa = await tx.empresa.create({
        data: {
          rut: cleanRut,
          razonSocial,
        },
      });

      const user = await tx.user.create({
        data: {
          email,
          passwordHash,
          nombre,
          role: "OWNER",
          empresaId: empresa.id,
        },
      });

      return { empresa, user };
    });

    return NextResponse.json({
      success: true,
      data: {
        userId: result.user.id,
        empresaId: result.empresa.id,
      },
    });
  } catch (error) {
    console.error("Error en registro:", error);
    return NextResponse.json(
      { success: false, error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
