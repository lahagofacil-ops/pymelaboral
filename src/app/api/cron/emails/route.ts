import { NextRequest, NextResponse } from "next/server";
import { procesarEmailsInteligentes } from "@/lib/email/scheduler";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const secret = searchParams.get("secret");

    if (!process.env.CRON_SECRET || secret !== process.env.CRON_SECRET) {
      return NextResponse.json(
        { success: false, error: "Secret inválido" },
        { status: 401 }
      );
    }

    const resultados = await procesarEmailsInteligentes();

    return NextResponse.json({
      success: true,
      data: {
        totalEnviados: resultados.filter((r) => r.enviado).length,
        totalFallidos: resultados.filter((r) => !r.enviado).length,
        detalle: resultados,
      },
    });
  } catch (error) {
    console.error("Error en cron de emails:", error);
    return NextResponse.json(
      { success: false, error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
