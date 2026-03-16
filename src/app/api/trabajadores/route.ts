import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";
import { crearTrabajadorSchema } from "@/lib/validations/worker";
import { validarRut, limpiarRut } from "@/lib/utils/rut";

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.empresaId) {
      return NextResponse.json(
        { success: false, error: "No autorizado" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const estado = searchParams.get("estado") || "";
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const skip = (page - 1) * limit;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: any = { empresaId: session.user.empresaId };

    if (estado && estado !== "TODOS") {
      where.estado = estado;
    }

    if (search) {
      where.OR = [
        { nombre: { contains: search, mode: "insensitive" } },
        { apellidoPaterno: { contains: search, mode: "insensitive" } },
        { apellidoMaterno: { contains: search, mode: "insensitive" } },
        { rut: { contains: limpiarRut(search) } },
      ];
    }

    const [trabajadores, total] = await Promise.all([
      prisma.trabajador.findMany({
        where,
        include: {
          contratos: {
            where: { estado: "VIGENTE" },
            select: { cargo: true, sueldoBase: true, tipo: true },
            take: 1,
          },
        },
        orderBy: { apellidoPaterno: "asc" },
        skip,
        take: limit,
      }),
      prisma.trabajador.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      data: trabajadores,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Error al obtener trabajadores:", error);
    return NextResponse.json(
      { success: false, error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.empresaId || !session?.user?.id) {
      return NextResponse.json(
        { success: false, error: "No autorizado" },
        { status: 401 }
      );
    }

    const body = await request.json();

    // Validar con Zod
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

    // Validar RUT
    if (!validarRut(data.rut)) {
      return NextResponse.json(
        { success: false, error: "RUT inválido" },
        { status: 400 }
      );
    }

    const rutLimpio = limpiarRut(data.rut);

    // Verificar RUT único en la empresa
    const existente = await prisma.trabajador.findFirst({
      where: {
        empresaId: session.user.empresaId,
        rut: rutLimpio,
      },
    });

    if (existente) {
      return NextResponse.json(
        {
          success: false,
          error: "Ya existe un trabajador con este RUT en la empresa",
        },
        { status: 409 }
      );
    }

    // Verificar sueldo mínimo desde reglas legales
    const reglaMinimo = await prisma.reglaLegal.findFirst({
      where: {
        clave: "sueldo_minimo",
        vigenciaDesde: { lte: new Date() },
        OR: [{ vigenciaHasta: null }, { vigenciaHasta: { gte: new Date() } }],
      },
      orderBy: { vigenciaDesde: "desc" },
    });

    const sueldoMinimo = reglaMinimo ? Number(reglaMinimo.valor) : 539000;

    // Crear trabajador
    const trabajador = await prisma.trabajador.create({
      data: {
        empresaId: session.user.empresaId,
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
        accion: "CREAR_TRABAJADOR",
        recursoId: trabajador.id,
        detalles: {
          rut: rutLimpio,
          nombre: `${data.nombre} ${data.apellidoPaterno}`,
          sueldoMinimo,
        },
      },
    });

    return NextResponse.json({ success: true, data: trabajador }, { status: 201 });
  } catch (error) {
    console.error("Error al crear trabajador:", error);
    return NextResponse.json(
      { success: false, error: "Error al crear trabajador" },
      { status: 500 }
    );
  }
}
