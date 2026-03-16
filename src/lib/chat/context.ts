import prisma from "@/lib/db";
import type { ContextoEmpresa } from "./system-prompt";

// Simple in-memory cache
const cache = new Map<string, { data: ContextoEmpresa; expiresAt: number }>();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

export async function obtenerContextoEmpresa(
  empresaId: string
): Promise<ContextoEmpresa> {
  // Check cache
  const cached = cache.get(empresaId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const empresa = await prisma.empresa.findUnique({
    where: { id: empresaId },
    select: {
      razonSocial: true,
      rut: true,
      plan: true,
      mutualidad: true,
      sistemaGratificacion: true,
    },
  });

  if (!empresa) {
    throw new Error("Empresa no encontrada");
  }

  const trabajadores = await prisma.trabajador.findMany({
    where: { empresaId, estado: "ACTIVO" },
    include: {
      contratos: {
        where: { estado: "VIGENTE" },
        orderBy: { createdAt: "desc" },
        take: 1,
        select: {
          sueldoBase: true,
          tipo: true,
          cargo: true,
        },
      },
      vacaciones: {
        where: { estado: "APROBADA" },
        select: { diasHabiles: true },
      },
    },
  });

  const now = new Date();

  const trabajadoresResumen = trabajadores.map((t) => {
    const contrato = t.contratos[0];
    const diasVacacionesTomadas = t.vacaciones.reduce(
      (sum, v) => sum + v.diasHabiles,
      0
    );
    const anosServicio = Math.floor(
      (now.getTime() - new Date(t.fechaIngreso).getTime()) /
        (365.25 * 24 * 60 * 60 * 1000)
    );
    const diasVacacionesLegales = 15 + Math.max(0, Math.floor((anosServicio - 10) / 3));
    const diasPendientes = Math.max(0, diasVacacionesLegales - diasVacacionesTomadas);

    return {
      nombre: `${t.nombre} ${t.apellidoPaterno}`,
      cargo: contrato?.cargo || "Sin cargo",
      sueldoBase: contrato ? Number(contrato.sueldoBase) : 0,
      tipoContrato: contrato?.tipo || "Sin contrato",
      fechaIngreso: new Date(t.fechaIngreso).toLocaleDateString("es-CL"),
      afp: t.afp,
      salud: t.salud,
      diasVacacionesPendientes: diasPendientes,
    };
  });

  // Get dashboard alerts
  const alertas = await obtenerAlertas(empresaId);

  const contexto: ContextoEmpresa = {
    nombre: empresa.razonSocial,
    rut: empresa.rut,
    plan: empresa.plan,
    mutualidad: empresa.mutualidad,
    sistemaGratificacion: empresa.sistemaGratificacion,
    trabajadoresActivos: trabajadores.length,
    trabajadores: trabajadoresResumen,
    alertas,
  };

  // Store in cache
  cache.set(empresaId, { data: contexto, expiresAt: Date.now() + CACHE_TTL });

  return contexto;
}

async function obtenerAlertas(
  empresaId: string
): Promise<{ title: string; description: string; level: string }[]> {
  const alertas: { title: string; description: string; level: string }[] = [];
  const now = new Date();

  // Cotizaciones pendientes
  const mesAnterior = (() => {
    const d = new Date(now);
    d.setMonth(d.getMonth() - 1);
    return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, "0")}`;
  })();

  const cotizPendientes = await prisma.cotizacion.count({
    where: {
      empresaId,
      periodo: mesAnterior,
      estadoPrevired: { in: ["PENDIENTE", "ATRASADA"] },
    },
  });

  if (cotizPendientes > 0) {
    alertas.push({
      title: `${cotizPendientes} cotizaciones pendientes`,
      description: `Cotizaciones del periodo ${mesAnterior} sin pagar`,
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
      description: "Solicitudes esperando aprobación",
      level: "importante",
    });
  }

  // Denuncias Karin abiertas
  const denuncias = await prisma.denunciaKarin.count({
    where: { empresaId, estado: { in: ["RECIBIDA", "EN_INVESTIGACION"] } },
  });
  if (denuncias > 0) {
    alertas.push({
      title: `${denuncias} denuncia(s) Ley Karin abierta(s)`,
      description: "Investigación debe concluir en 30 días",
      level: "urgente",
    });
  }

  // Contratos sin escriturar > 10 días
  const sinEscriturar = await prisma.contrato.count({
    where: {
      empresaId,
      estado: { in: ["BORRADOR", "VIGENTE"] },
      fechaEscrituracion: null,
      fechaInicio: { lt: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000) },
    },
  });
  if (sinEscriturar > 0) {
    alertas.push({
      title: `${sinEscriturar} contrato(s) sin escriturar`,
      description: "Plazo legal de 15 días para escriturar",
      level: "importante",
    });
  }

  return alertas;
}
