import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";
import { obtenerContextoEmpresa } from "@/lib/chat/context";
import { buildSystemPrompt } from "@/lib/chat/system-prompt";

const PLAN_LIMITS: Record<string, number> = {
  STARTER: 10,
  PROFESIONAL: 30,
  BUSINESS: 999,
};

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.empresaId || !session.user.id) {
      return NextResponse.json(
        { success: false, error: "No autorizado" },
        { status: 401 }
      );
    }

    // Only management roles
    const role = session.user.role;
    if (role === "WORKER") {
      return NextResponse.json(
        { success: false, error: "No autorizado" },
        { status: 403 }
      );
    }

    const empresaId = session.user.empresaId;
    const userId = session.user.id;

    // Get plan
    const empresa = await prisma.empresa.findUnique({
      where: { id: empresaId },
      select: { plan: true },
    });
    const plan = empresa?.plan || "STARTER";
    const limite = PLAN_LIMITS[plan] || 10;

    // Check daily usage
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    let usage = await prisma.chatUsage.findUnique({
      where: { empresaId_fecha: { empresaId, fecha: hoy } },
    });

    if (!usage) {
      usage = await prisma.chatUsage.create({
        data: { empresaId, fecha: hoy, consultas: 0, limite },
      });
    }

    if (usage.consultas >= limite) {
      return NextResponse.json(
        {
          success: false,
          error: `Has alcanzado el límite de ${limite} consultas diarias de tu plan ${plan}. Mejora tu plan para más consultas.`,
          consultasUsadas: usage.consultas,
          limite,
        },
        { status: 429 }
      );
    }

    // Parse body
    const body = await req.json();
    const mensaje = (body.mensaje || "").trim();

    if (!mensaje) {
      return NextResponse.json(
        { success: false, error: "El mensaje no puede estar vacío" },
        { status: 400 }
      );
    }

    if (mensaje.length > 2000) {
      return NextResponse.json(
        { success: false, error: "El mensaje no puede exceder 2000 caracteres" },
        { status: 400 }
      );
    }

    // Get company context
    const contexto = await obtenerContextoEmpresa(empresaId);

    // Get last 10 messages for conversation context
    const historial = await prisma.chatMessage.findMany({
      where: { empresaId },
      orderBy: { createdAt: "desc" },
      take: 10,
    });

    const mensajesAnteriores = historial
      .reverse()
      .map((m) => ({
        role: m.role === "USER" ? ("user" as const) : ("assistant" as const),
        content: m.content,
      }));

    // Call Anthropic
    const anthropic = new Anthropic();

    const response = await anthropic.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 1024,
      system: buildSystemPrompt(contexto),
      messages: [
        ...mensajesAnteriores,
        { role: "user", content: mensaje },
      ],
    });

    const respuestaTexto =
      response.content[0].type === "text" ? response.content[0].text : "";

    // Save messages
    await prisma.chatMessage.createMany({
      data: [
        { empresaId, userId, role: "USER", content: mensaje },
        { empresaId, userId, role: "ASSISTANT", content: respuestaTexto },
      ],
    });

    // Increment usage
    await prisma.chatUsage.update({
      where: { empresaId_fecha: { empresaId, fecha: hoy } },
      data: { consultas: { increment: 1 } },
    });

    return NextResponse.json({
      success: true,
      data: {
        respuesta: respuestaTexto,
        consultasUsadas: usage.consultas + 1,
        limite,
      },
    });
  } catch (error) {
    console.error("Error en chat:", error);
    return NextResponse.json(
      { success: false, error: "Error al procesar tu consulta" },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.empresaId) {
      return NextResponse.json(
        { success: false, error: "No autorizado" },
        { status: 401 }
      );
    }

    const empresaId = session.user.empresaId;

    // Get last 50 messages
    const mensajes = await prisma.chatMessage.findMany({
      where: { empresaId },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    // Get today's usage
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    const usage = await prisma.chatUsage.findUnique({
      where: { empresaId_fecha: { empresaId, fecha: hoy } },
    });

    const empresa = await prisma.empresa.findUnique({
      where: { id: empresaId },
      select: { plan: true },
    });
    const plan = empresa?.plan || "STARTER";
    const limite = PLAN_LIMITS[plan] || 10;

    return NextResponse.json({
      success: true,
      data: {
        mensajes: mensajes.reverse().map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          createdAt: m.createdAt,
        })),
        consultasUsadas: usage?.consultas || 0,
        limite,
      },
    });
  } catch (error) {
    console.error("Error al obtener historial:", error);
    return NextResponse.json(
      { success: false, error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
