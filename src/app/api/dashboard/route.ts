import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";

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
    const now = new Date();
    const mesActual = `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, "0")}`;
    const mesAnterior = (() => {
      const d = new Date(now);
      d.setMonth(d.getMonth() - 1);
      return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, "0")}`;
    })();

    // Stats
    const [
      trabajadoresActivos,
      contratosVigentes,
      cotizacionesPendientes,
      contratos,
      liquidacionesMes,
    ] = await Promise.all([
      prisma.trabajador.count({
        where: { empresaId, estado: "ACTIVO" },
      }),
      prisma.contrato.count({
        where: { empresaId, estado: "VIGENTE" },
      }),
      prisma.cotizacion.count({
        where: { empresaId, estadoPrevired: { in: ["PENDIENTE", "ATRASADA"] } },
      }),
      prisma.contrato.findMany({
        where: { empresaId, estado: "VIGENTE" },
        select: { sueldoBase: true },
      }),
      prisma.liquidacion.count({
        where: { empresaId, periodo: mesActual },
      }),
    ]);

    const costoNominaMes = contratos.reduce(
      (sum, c) => sum + Number(c.sueldoBase),
      0
    );

    // Alertas dinámicas
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const alertas: any[] = [];

    // === COTIZACIONES ALERTS ===
    // Check cotizaciones del mes anterior
    const cotizacionesMesAnterior = await prisma.cotizacion.findMany({
      where: { empresaId, periodo: mesAnterior },
    });

    if (cotizacionesMesAnterior.length > 0) {
      const pendientesMesAnt = cotizacionesMesAnterior.filter(
        (c) => c.estadoPrevired === "PENDIENTE" || c.estadoPrevired === "ATRASADA"
      );

      if (pendientesMesAnt.length > 0) {
        // Check if past due date (day 10 of current month)
        const [aAnt, mAnt] = mesAnterior.split("-").map(Number);
        const fechaLimite = new Date(aAnt, mAnt, 10); // next month day 10

        if (now > fechaLimite) {
          const uf = 38700;
          const multa = Math.round(0.5 * uf * pendientesMesAnt.length);
          alertas.push({
            title: `Cotizaciones de ${new Date(aAnt, mAnt - 1).toLocaleDateString("es-CL", { month: "long" })} atrasadas`,
            description: `Vencieron el día 10. Multa estimada: $${multa.toLocaleString("es-CL")} (0,5 UF/trabajador)`,
            level: "urgente",
            href: "/cotizaciones",
          });
        } else {
          const diasRestantes = Math.ceil(
            (fechaLimite.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
          );
          alertas.push({
            title: `Cotizaciones de ${new Date(aAnt, mAnt - 1).toLocaleDateString("es-CL", { month: "long" })} pendientes`,
            description: `Vencen el ${fechaLimite.toLocaleDateString("es-CL")} (${diasRestantes} días)`,
            level: "importante",
            href: "/cotizaciones",
          });
        }
      }
    }

    // Check if liquidaciones exist but cotizaciones don't
    const liquidacionesAprobadas = await prisma.liquidacion.count({
      where: { empresaId, periodo: mesAnterior, estado: { in: ["APROBADA", "PAGADA"] } },
    });
    if (liquidacionesAprobadas > 0 && cotizacionesMesAnterior.length === 0) {
      alertas.push({
        title: "Liquidaciones listas para generar cotizaciones",
        description: `Hay ${liquidacionesAprobadas} liquidaciones aprobadas sin cotizaciones generadas.`,
        level: "info",
        href: "/cotizaciones",
      });
    }

    // === CONTRATOS ALERTS ===
    // Contratos sin escriturar
    const sinEscriturar = await prisma.contrato.findMany({
      where: {
        empresaId,
        estado: { in: ["BORRADOR", "VIGENTE"] },
        fechaEscrituracion: null,
      },
      include: {
        trabajador: { select: { nombre: true, apellidoPaterno: true } },
      },
    });

    for (const c of sinEscriturar) {
      const fechaInicio = new Date(c.fechaInicio);
      const diasDesde = Math.floor(
        (now.getTime() - fechaInicio.getTime()) / (1000 * 60 * 60 * 24)
      );
      if (diasDesde > 15) {
        alertas.push({
          title: `Contrato sin escriturar — ${c.trabajador.nombre} ${c.trabajador.apellidoPaterno}`,
          description:
            "El plazo legal de 15 días para escriturar ha sido excedido. El empleador puede ser sancionado.",
          level: "urgente",
          href: "/contratos",
        });
      } else if (diasDesde > 10) {
        alertas.push({
          title: `Escrituración pendiente — ${c.trabajador.nombre} ${c.trabajador.apellidoPaterno}`,
          description: `Quedan ${15 - diasDesde} días para escriturar el contrato.`,
          level: "importante",
          href: "/contratos",
        });
      }
    }

    // Contratos plazo fijo por vencer
    const plazosFijos = await prisma.contrato.findMany({
      where: {
        empresaId,
        tipo: "PLAZO_FIJO",
        estado: "VIGENTE",
        fechaTermino: { not: null },
      },
      include: {
        trabajador: { select: { nombre: true, apellidoPaterno: true } },
      },
    });

    for (const c of plazosFijos) {
      if (!c.fechaTermino) continue;
      const fechaTermino = new Date(c.fechaTermino);
      const diasRestantes = Math.floor(
        (fechaTermino.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
      );
      if (diasRestantes < 0) {
        alertas.push({
          title: `Contrato vencido — ${c.trabajador.nombre} ${c.trabajador.apellidoPaterno}`,
          description:
            "El contrato a plazo fijo ha expirado. Se requiere acción inmediata.",
          level: "urgente",
          href: "/contratos",
        });
      } else if (diasRestantes <= 30) {
        alertas.push({
          title: `Contrato por vencer — ${c.trabajador.nombre} ${c.trabajador.apellidoPaterno}`,
          description: `El contrato a plazo fijo vence en ${diasRestantes} días (${fechaTermino.toLocaleDateString("es-CL")}).`,
          level: "importante",
          href: "/contratos",
        });
      }
    }

    // === VACACIONES ALERTS ===
    const vacacionesPendientes = await prisma.vacacion.count({
      where: {
        empresaId,
        estado: "PENDIENTE",
      },
    });
    if (vacacionesPendientes > 0) {
      alertas.push({
        title: `${vacacionesPendientes} solicitud${vacacionesPendientes > 1 ? "es" : ""} de vacaciones pendiente${vacacionesPendientes > 1 ? "s" : ""}`,
        description: "Hay solicitudes de vacaciones esperando aprobación.",
        level: "importante",
        href: "/vacaciones",
      });
    }

    // === LEY KARIN ALERTS ===
    const protocoloKarin = await prisma.documento.findFirst({
      where: { empresaId, tipo: "PROTOCOLO_KARIN" },
    });
    if (!protocoloKarin) {
      alertas.push({
        title: "Protocolo Ley Karin no generado",
        description: "La Ley 21.643 exige un protocolo de prevención del acoso. Genéralo en Ley Karin.",
        level: "urgente",
        href: "/ley-karin",
      });
    }

    const denunciasAbiertas = await prisma.denunciaKarin.count({
      where: {
        empresaId,
        estado: { in: ["RECIBIDA", "EN_INVESTIGACION"] },
      },
    });
    if (denunciasAbiertas > 0) {
      alertas.push({
        title: `${denunciasAbiertas} denuncia${denunciasAbiertas > 1 ? "s" : ""} Ley Karin abierta${denunciasAbiertas > 1 ? "s" : ""}`,
        description: "Recuerda que la investigación debe concluir en 30 días corridos.",
        level: "urgente",
        href: "/ley-karin",
      });
    }

    // === JORNADA ALERTS ===
    // Info: reducción jornada
    const reduccionJornada = new Date("2026-04-26");
    const diasParaReduccion = Math.floor(
      (reduccionJornada.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
    );
    if (diasParaReduccion > 0 && diasParaReduccion <= 60) {
      alertas.push({
        title: "Reducción de jornada laboral",
        description: `A partir del 26 de abril 2026, la jornada máxima será de 42 horas semanales. Faltan ${diasParaReduccion} días.`,
        level: "info",
      });
    }

    // Próximos feriados
    const feriados = await prisma.feriado.findMany({
      where: {
        fecha: {
          gte: now,
          lte: new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000),
        },
      },
      orderBy: { fecha: "asc" },
      take: 5,
    });

    // Vencimientos (próximos 60 días)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const vencimientos: any[] = [];

    // Plazo cotizaciones (día 10 del mes siguiente)
    const mesSiguiente = new Date(now.getFullYear(), now.getMonth() + 1, 10);
    if (
      mesSiguiente.getTime() - now.getTime() <
      60 * 24 * 60 * 60 * 1000
    ) {
      const mesNombre = now.toLocaleDateString("es-CL", { month: "long" });
      vencimientos.push({
        fecha: mesSiguiente.toISOString(),
        nombre: `Plazo cotizaciones ${mesNombre}`,
        tipo: "cotizacion",
      });
    }

    // Contratos por vencer
    for (const c of plazosFijos) {
      if (!c.fechaTermino) continue;
      const fechaTermino = new Date(c.fechaTermino);
      const diasRestantes = Math.floor(
        (fechaTermino.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
      );
      if (diasRestantes > 0 && diasRestantes <= 60) {
        vencimientos.push({
          fecha: fechaTermino.toISOString(),
          nombre: `Vencimiento contrato — ${c.trabajador.nombre} ${c.trabajador.apellidoPaterno}`,
          tipo: "contrato",
        });
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        stats: {
          trabajadoresActivos,
          costoNominaMes,
          cotizacionesPendientes,
          contratosVigentes,
        },
        alertas: alertas.sort((a, b) => {
          const priority = { urgente: 0, importante: 1, info: 2 };
          return (
            (priority[a.level as keyof typeof priority] ?? 3) -
            (priority[b.level as keyof typeof priority] ?? 3)
          );
        }),
        feriados: feriados.map((f) => ({
          fecha: f.fecha.toISOString(),
          nombre: f.nombre,
          irrenunciable: f.irrenunciable,
        })),
        vencimientos: vencimientos.sort(
          (a, b) =>
            new Date(a.fecha).getTime() - new Date(b.fecha).getTime()
        ),
      },
    });
  } catch (error) {
    console.error("Error al obtener dashboard:", error);
    return NextResponse.json(
      { success: false, error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
