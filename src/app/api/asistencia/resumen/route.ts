import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";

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
    const periodo = searchParams.get("periodo");

    if (!periodo) {
      return NextResponse.json(
        { success: false, error: "periodo es requerido (formato YYYY-MM)" },
        { status: 400 }
      );
    }

    const [anio, mes] = periodo.split("-").map(Number);
    const inicioMes = new Date(anio, mes - 1, 1);
    const finMes = new Date(anio, mes, 0);

    // WORKER: solo puede ver su propio resumen
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const trabajadorWhere: any = {
      empresaId: session.user.empresaId,
      estado: { not: "DESVINCULADO" },
    };
    if (session.user.role === "WORKER") {
      if (!session.user.trabajadorId) {
        return NextResponse.json({ success: true, data: [] });
      }
      trabajadorWhere.id = session.user.trabajadorId;
    }

    // Get workers
    const trabajadores = await prisma.trabajador.findMany({
      where: trabajadorWhere,
      select: {
        id: true,
        nombre: true,
        apellidoPaterno: true,
        apellidoMaterno: true,
        rut: true,
      },
    });

    // Get all attendance for the period
    const asistencias = await prisma.asistencia.findMany({
      where: {
        empresaId: session.user.empresaId,
        fecha: { gte: inicioMes, lte: finMes },
      },
    });

    // Get contracts for hours per week
    const contratos = await prisma.contrato.findMany({
      where: {
        empresaId: session.user.empresaId,
        estado: "VIGENTE",
      },
      select: {
        trabajadorId: true,
        horasSemanales: true,
        distribucionDias: true,
      },
    });

    const contratoMap = new Map(
      contratos.map((c) => [c.trabajadorId, c])
    );

    // Group attendance by worker
    const asistenciaPorTrabajador = new Map<string, typeof asistencias>();
    for (const a of asistencias) {
      const arr = asistenciaPorTrabajador.get(a.trabajadorId) || [];
      arr.push(a);
      asistenciaPorTrabajador.set(a.trabajadorId, arr);
    }

    // Calculate days in period (up to today)
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    // Get feriados del mes
    const feriados = await prisma.feriado.findMany({
      where: { fecha: { gte: inicioMes, lte: finMes } },
    });
    const feriadoSet = new Set(
      feriados.map((f) => new Date(f.fecha).toISOString().split("T")[0])
    );

    const resumen = trabajadores.map((t) => {
      const regs = asistenciaPorTrabajador.get(t.id) || [];
      const contrato = contratoMap.get(t.id);
      const horasSemanales = contrato?.horasSemanales ?? 42;
      const distribucionDias = contrato?.distribucionDias ?? 5;

      let diasTrabajados = 0;
      let horasOrdinarias = 0;
      let horasExtra = 0;
      let inasistencias = 0;
      let atrasos = 0;

      // Count working days that have passed
      const regMap = new Map(
        regs.map((r) => [new Date(r.fecha).toISOString().split("T")[0], r])
      );

      const lastDay = Math.min(finMes.getDate(), hoy.getDate() <= finMes.getDate() && hoy.getMonth() === mes - 1 && hoy.getFullYear() === anio ? hoy.getDate() : finMes.getDate());

      for (let d = 1; d <= lastDay; d++) {
        const fecha = new Date(anio, mes - 1, d);
        if (fecha > hoy) break;

        const diaSemana = fecha.getDay();
        const fechaStr = fecha.toISOString().split("T")[0];

        // Skip non-working days
        if (diaSemana === 0) continue;
        if (distribucionDias <= 5 && diaSemana === 6) continue;
        if (feriadoSet.has(fechaStr)) continue;

        const reg = regMap.get(fechaStr);
        if (reg) {
          if (reg.tipoDia === "VACACION" || reg.tipoDia === "PERMISO" || reg.tipoDia === "LICENCIA") {
            continue; // Don't count as absence
          }
          if (reg.entrada) {
            diasTrabajados++;
            horasOrdinarias += Number(reg.horasOrdinarias ?? 0);
            horasExtra += Number(reg.horasExtra ?? 0);

            // Check for late arrival (after 8:35)
            const entradaDate = new Date(reg.entrada);
            const minutos = entradaDate.getHours() * 60 + entradaDate.getMinutes();
            if (minutos > 8 * 60 + 35) {
              atrasos++;
            }
          } else {
            inasistencias++;
          }
        } else {
          inasistencias++;
        }
      }

      return {
        trabajadorId: t.id,
        nombre: `${t.nombre} ${t.apellidoPaterno}`,
        rut: t.rut,
        diasTrabajados,
        horasOrdinarias: Math.round(horasOrdinarias * 100) / 100,
        horasExtra: Math.round(horasExtra * 100) / 100,
        inasistencias,
        atrasos,
        jornadaContratada: horasSemanales,
      };
    });

    return NextResponse.json({ success: true, data: resumen });
  } catch (error) {
    console.error("Error al obtener resumen:", error);
    return NextResponse.json(
      { success: false, error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
