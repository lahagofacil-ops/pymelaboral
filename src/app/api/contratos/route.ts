import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";
import { crearContratoSchema } from "@/lib/validations/contract";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.empresaId) {
      return NextResponse.json(
        { success: false, error: "No autorizado" },
        { status: 401 }
      );
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: any = { empresaId: session.user.empresaId };

    // WORKER: solo puede ver su propio contrato
    if (session.user.role === "WORKER") {
      if (!session.user.trabajadorId) {
        return NextResponse.json({ success: true, data: [] });
      }
      where.trabajadorId = session.user.trabajadorId;
    }

    const contratos = await prisma.contrato.findMany({
      where,
      include: {
        trabajador: {
          select: {
            id: true,
            nombre: true,
            apellidoPaterno: true,
            apellidoMaterno: true,
            rut: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ success: true, data: contratos });
  } catch (error) {
    console.error("Error al obtener contratos:", error);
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

    const parsed = crearContratoSchema.safeParse(body);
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

    // Verificar que el trabajador pertenece a la empresa
    const trabajador = await prisma.trabajador.findFirst({
      where: {
        id: data.trabajadorId,
        empresaId: session.user.empresaId,
        estado: { not: "DESVINCULADO" },
      },
    });

    if (!trabajador) {
      return NextResponse.json(
        { success: false, error: "Trabajador no encontrado o desvinculado" },
        { status: 404 }
      );
    }

    // Verificar que no tenga contrato vigente
    const contratoVigente = await prisma.contrato.findFirst({
      where: {
        trabajadorId: data.trabajadorId,
        estado: "VIGENTE",
      },
    });

    if (contratoVigente) {
      return NextResponse.json(
        {
          success: false,
          error:
            "El trabajador ya tiene un contrato vigente. Debe terminar el actual antes de crear uno nuevo.",
        },
        { status: 409 }
      );
    }

    // Verificar sueldo mínimo
    const reglaMinimo = await prisma.reglaLegal.findFirst({
      where: {
        clave: "sueldo_minimo",
        vigenciaDesde: { lte: new Date() },
        OR: [{ vigenciaHasta: null }, { vigenciaHasta: { gte: new Date() } }],
      },
      orderBy: { vigenciaDesde: "desc" },
    });
    const sueldoMinimo = reglaMinimo ? Number(reglaMinimo.valor) : 539000;

    if (data.tipo === "PART_TIME") {
      const proporcion = data.horasSemanales / 42;
      const minimoProporcional = Math.round(sueldoMinimo * proporcion);
      if (data.sueldoBase < minimoProporcional) {
        return NextResponse.json(
          {
            success: false,
            error: `El sueldo mínimo proporcional para ${data.horasSemanales} horas es $${minimoProporcional.toLocaleString("es-CL")}`,
          },
          { status: 400 }
        );
      }
    } else if (data.sueldoBase < sueldoMinimo) {
      return NextResponse.json(
        {
          success: false,
          error: `El sueldo base no puede ser inferior al mínimo legal ($${sueldoMinimo.toLocaleString("es-CL")})`,
        },
        { status: 400 }
      );
    }

    // Calcular deadline de escrituración
    const fechaInicio = new Date(data.fechaInicio);
    let diasEscrituracion = 15;
    if (data.tipo === "PLAZO_FIJO" && data.fechaTermino) {
      const fechaTermino = new Date(data.fechaTermino);
      const diffDays =
        (fechaTermino.getTime() - fechaInicio.getTime()) / (1000 * 60 * 60 * 24);
      if (diffDays < 30) diasEscrituracion = 5;
    }

    const contrato = await prisma.contrato.create({
      data: {
        empresaId: session.user.empresaId,
        trabajadorId: data.trabajadorId,
        tipo: data.tipo,
        fechaInicio,
        fechaTermino: data.fechaTermino ? new Date(data.fechaTermino) : null,
        sueldoBase: data.sueldoBase,
        gratificacion: data.gratificacion,
        jornadaTipo: data.jornadaTipo,
        horasSemanales: data.horasSemanales,
        distribucionDias: data.distribucionDias,
        cargo: data.cargo,
        funciones: data.funciones,
        lugarTrabajo: data.lugarTrabajo,
        clausulasExtra: data.clausulasExtra ? { texto: data.clausulasExtra } : undefined,
        estado: "BORRADOR",
      },
      include: { trabajador: true },
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        empresaId: session.user.empresaId,
        accion: "CREAR_CONTRATO",
        recursoId: contrato.id,
        detalles: {
          trabajadorId: data.trabajadorId,
          tipo: data.tipo,
          sueldoBase: data.sueldoBase,
          diasEscrituracion,
        },
      },
    });

    return NextResponse.json({ success: true, data: contrato }, { status: 201 });
  } catch (error) {
    console.error("Error al crear contrato:", error);
    return NextResponse.json(
      { success: false, error: "Error al crear contrato" },
      { status: 500 }
    );
  }
}
