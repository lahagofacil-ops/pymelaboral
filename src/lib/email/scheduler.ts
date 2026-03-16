import prisma from "@/lib/db";
import { enviarEmail } from "./send";
import {
  emailAlertaUrgente,
  emailResumenBisemanal,
  emailRecordatorio,
} from "./templates";

interface EmailResult {
  empresaId: string;
  empresa: string;
  tipo: string;
  destinatario: string;
  enviado: boolean;
}

export async function procesarEmailsInteligentes(): Promise<EmailResult[]> {
  const resultados: EmailResult[] = [];
  const now = new Date();
  const hoy = new Date(now);
  hoy.setHours(0, 0, 0, 0);

  // Get all active companies with their owner
  const empresas = await prisma.empresa.findMany({
    where: { activo: true },
    include: {
      usuarios: {
        where: { role: "OWNER", activo: true },
        select: { id: true, email: true, nombre: true, lastLoginAt: true },
        take: 1,
      },
    },
  });

  for (const empresa of empresas) {
    const owner = empresa.usuarios[0];
    if (!owner) continue;

    const alertas = await obtenerAlertasEmpresa(empresa.id);
    const urgentes = alertas.filter((a) => a.level === "urgente");
    const totalPendientes = alertas.length;

    // ========== EMAILS URGENTES ==========
    if (urgentes.length > 0) {
      // Check: no urgent email sent TODAY for this company
      const yaEnviado = await prisma.emailLog.findFirst({
        where: {
          empresaId: empresa.id,
          tipo: "URGENTE",
          createdAt: { gte: hoy },
        },
      });

      if (!yaEnviado) {
        const { subject, html } = emailAlertaUrgente(
          empresa.razonSocial,
          urgentes
        );
        const enviado = await enviarEmail({
          to: owner.email,
          subject,
          html,
        });

        if (enviado) {
          await prisma.emailLog.create({
            data: {
              empresaId: empresa.id,
              tipo: "URGENTE",
              destinatario: owner.email,
              subject,
            },
          });
        }

        resultados.push({
          empresaId: empresa.id,
          empresa: empresa.razonSocial,
          tipo: "URGENTE",
          destinatario: owner.email,
          enviado,
        });
      }
    }

    // ========== RESUMEN BISEMANAL (lunes y jueves) ==========
    const diaSemana = now.getDay(); // 0=dom, 1=lun, 4=jue
    if ((diaSemana === 1 || diaSemana === 4) && totalPendientes > 0) {
      const yaEnviado = await prisma.emailLog.findFirst({
        where: {
          empresaId: empresa.id,
          tipo: "RESUMEN",
          createdAt: { gte: hoy },
        },
      });

      if (!yaEnviado) {
        const trabajadoresActivos = await prisma.trabajador.count({
          where: { empresaId: empresa.id, estado: "ACTIVO" },
        });

        const { subject, html } = emailResumenBisemanal(
          empresa.razonSocial,
          { trabajadores: trabajadoresActivos, pendientes: totalPendientes },
          alertas
        );

        const enviado = await enviarEmail({
          to: owner.email,
          subject,
          html,
        });

        if (enviado) {
          await prisma.emailLog.create({
            data: {
              empresaId: empresa.id,
              tipo: "RESUMEN",
              destinatario: owner.email,
              subject,
            },
          });
        }

        resultados.push({
          empresaId: empresa.id,
          empresa: empresa.razonSocial,
          tipo: "RESUMEN",
          destinatario: owner.email,
          enviado,
        });
      }
    }

    // ========== RECORDATORIO (si no entra en 3+ días) ==========
    if (totalPendientes > 0 && owner.lastLoginAt) {
      const diasSinEntrar = Math.floor(
        (now.getTime() - new Date(owner.lastLoginAt).getTime()) /
          (1000 * 60 * 60 * 24)
      );

      if (diasSinEntrar >= 3) {
        // Check: no reminder in last 7 days
        const sieteDiasAtras = new Date(
          now.getTime() - 7 * 24 * 60 * 60 * 1000
        );
        const yaEnviado = await prisma.emailLog.findFirst({
          where: {
            empresaId: empresa.id,
            tipo: "RECORDATORIO",
            createdAt: { gte: sieteDiasAtras },
          },
        });

        if (!yaEnviado) {
          const { subject, html } = emailRecordatorio(
            empresa.razonSocial,
            diasSinEntrar,
            totalPendientes
          );

          const enviado = await enviarEmail({
            to: owner.email,
            subject,
            html,
          });

          if (enviado) {
            await prisma.emailLog.create({
              data: {
                empresaId: empresa.id,
                tipo: "RECORDATORIO",
                destinatario: owner.email,
                subject,
              },
            });
          }

          resultados.push({
            empresaId: empresa.id,
            empresa: empresa.razonSocial,
            tipo: "RECORDATORIO",
            destinatario: owner.email,
            enviado,
          });
        }
      }
    }
  }

  return resultados;
}

async function obtenerAlertasEmpresa(
  empresaId: string
): Promise<{ title: string; description: string; level: string }[]> {
  const alertas: { title: string; description: string; level: string }[] = [];
  const now = new Date();

  // Cotizaciones atrasadas (pasado día 10 del mes)
  const mesAnterior = (() => {
    const d = new Date(now);
    d.setMonth(d.getMonth() - 1);
    return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, "0")}`;
  })();

  const [aAnt, mAnt] = mesAnterior.split("-").map(Number);
  const fechaLimitePago = new Date(aAnt, mAnt, 10); // day 10 of next month

  if (now > fechaLimitePago) {
    const atrasadas = await prisma.cotizacion.count({
      where: {
        empresaId,
        periodo: mesAnterior,
        estadoPrevired: { in: ["PENDIENTE", "ATRASADA"] },
      },
    });
    if (atrasadas > 0) {
      alertas.push({
        title: `${atrasadas} cotizaciones atrasadas`,
        description: `Vencieron el ${fechaLimitePago.toLocaleDateString("es-CL")}. Riesgo de multa.`,
        level: "urgente",
      });
    }
  }

  // Contratos vencidos
  const contratosVencidos = await prisma.contrato.count({
    where: {
      empresaId,
      tipo: "PLAZO_FIJO",
      estado: "VIGENTE",
      fechaTermino: { lt: now },
    },
  });
  if (contratosVencidos > 0) {
    alertas.push({
      title: `${contratosVencidos} contrato(s) vencido(s)`,
      description: "Contratos a plazo fijo que ya expiraron",
      level: "urgente",
    });
  }

  // Contratos sin escriturar > 15 días
  const sinEscriturar = await prisma.contrato.count({
    where: {
      empresaId,
      fechaEscrituracion: null,
      estado: { in: ["BORRADOR", "VIGENTE"] },
      fechaInicio: { lt: new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000) },
    },
  });
  if (sinEscriturar > 0) {
    alertas.push({
      title: `${sinEscriturar} contrato(s) sin escriturar`,
      description: "Plazo legal de 15 días excedido",
      level: "urgente",
    });
  }

  // Vacaciones pendientes
  const vacPendientes = await prisma.vacacion.count({
    where: { empresaId, estado: "PENDIENTE" },
  });
  if (vacPendientes > 0) {
    alertas.push({
      title: `${vacPendientes} vacaciones por aprobar`,
      description: "Solicitudes de vacaciones pendientes",
      level: "importante",
    });
  }

  // Denuncias Karin
  const denuncias = await prisma.denunciaKarin.count({
    where: { empresaId, estado: { in: ["RECIBIDA", "EN_INVESTIGACION"] } },
  });
  if (denuncias > 0) {
    alertas.push({
      title: `${denuncias} denuncia(s) Ley Karin`,
      description: "Investigación debe resolverse en 30 días",
      level: "urgente",
    });
  }

  // Protocolo Karin faltante
  const protocoloKarin = await prisma.documento.findFirst({
    where: { empresaId, tipo: "PROTOCOLO_KARIN" },
  });
  if (!protocoloKarin) {
    alertas.push({
      title: "Protocolo Ley Karin faltante",
      description: "La Ley 21.643 lo exige obligatoriamente",
      level: "importante",
    });
  }

  return alertas;
}
