/**
 * Seed Demo: "Ferretería El Tornillo Ltda."
 * 8 trabajadores, 3 meses de datos realistas
 * Usa el motor legal real (calculator-offline) para liquidaciones
 */

import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import {
  ejecutarCalculo,
  type LiquidacionInput,
  type TasasCalculo,
} from "../src/lib/legal-engine/calculator-offline";

const connectionString =
  process.env.DATABASE_URL ||
  "postgresql://postgres:postgres@localhost:5432/pymelaboral";
const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

// AFP comisiones
const AFP_COMISIONES: Record<string, number> = {
  Uno: 0.0046,
  Modelo: 0.0058,
  Cuprum: 0.0069,
  PlanVital: 0.0116,
  Capital: 0.0125,
  Habitat: 0.0127,
  ProVida: 0.0145,
};

// Tasas base para cálculos
const TASAS_BASE: Omit<TasasCalculo, "tasaComision" | "esPlazoFijoOFaena"> = {
  tasaAfpObligatoria: 0.1,
  tasaFonasa: 0.07,
  tasaSis: 0.0154,
  tasaCesantiaTrab: 0.006,
  tasaCesantiaEmp: 0.024,
  tasaReforma: 0.01,
  recargoHoraExtra: 1.5,
  topeAfp: 90 * 38700,
  topeCesantia: 135.2 * 38700,
  sueldoMinimo: 539000,
};

const PERIODOS = ["2025-12", "2026-01", "2026-02"];

async function main() {
  console.log("🔧 Seed Demo: Ferretería El Tornillo Ltda.");
  console.log("==========================================\n");

  // Don't clean — this is additive to base seed
  // Check if demo company already exists
  const existing = await prisma.empresa.findFirst({
    where: { rut: "765432109" },
  });
  if (existing) {
    console.log("⚠️  Demo company already exists. Cleaning up...");
    // Clean demo data
    await prisma.auditLog.deleteMany({ where: { empresaId: existing.id } });
    await prisma.cotizacion.deleteMany({ where: { empresaId: existing.id } });
    await prisma.liquidacion.deleteMany({ where: { empresaId: existing.id } });
    await prisma.asistencia.deleteMany({ where: { empresaId: existing.id } });
    await prisma.vacacion.deleteMany({ where: { empresaId: existing.id } });
    await prisma.permiso.deleteMany({ where: { empresaId: existing.id } });
    await prisma.finiquito.deleteMany({ where: { empresaId: existing.id } });
    await prisma.documento.deleteMany({ where: { empresaId: existing.id } });
    await prisma.denunciaKarin.deleteMany({ where: { empresaId: existing.id } });
    await prisma.contrato.deleteMany({ where: { empresaId: existing.id } });
    await prisma.trabajador.deleteMany({ where: { empresaId: existing.id } });
    await prisma.user.deleteMany({ where: { empresaId: existing.id } });
    await prisma.empresa.delete({ where: { id: existing.id } });
  }

  // ============================================
  // EMPRESA
  // ============================================
  console.log("1. Creando empresa...");
  const empresa = await prisma.empresa.create({
    data: {
      rut: "765432109",
      razonSocial: "Ferretería El Tornillo Ltda.",
      nombreFantasia: "El Tornillo",
      giro: "Venta al por menor de artículos de ferretería",
      direccion: "Av. Matta 2580",
      comuna: "Santiago",
      region: "Metropolitana",
      telefono: "+56228765432",
      email: "contacto@eltornillo.cl",
      mutualidad: "ACHS",
      tasaMutual: 0.0095,
      sistemaGratificacion: "ART50",
      plan: "PROFESIONAL",
      representanteNombre: "Roberto Fuentes Cárdenas",
      representanteRut: "123456789",
      representanteCargo: "Gerente General",
      colorPrincipal: "#B45309",
    },
  });

  // ============================================
  // USUARIOS
  // ============================================
  console.log("2. Creando usuarios...");
  const ownerPw = await bcrypt.hash("Tornillo2026!", 12);

  const ownerUser = await prisma.user.create({
    data: {
      email: "roberto@eltornillo.cl",
      passwordHash: ownerPw,
      nombre: "Roberto Fuentes",
      role: "OWNER",
      empresaId: empresa.id,
    },
  });

  const adminPw = await bcrypt.hash("Admin2026!", 12);
  await prisma.user.create({
    data: {
      email: "admin@eltornillo.cl",
      passwordHash: adminPw,
      nombre: "Carolina Silva",
      role: "ADMIN",
      empresaId: empresa.id,
    },
  });

  // ============================================
  // TRABAJADORES (8)
  // ============================================
  console.log("3. Creando 8 trabajadores...");

  const trabajadoresData = [
    {
      rut: "167890123",
      nombre: "Pedro",
      apellidoPaterno: "Araya",
      apellidoMaterno: "López",
      fechaNacimiento: new Date("1988-03-22"),
      sexo: "M",
      estadoCivil: "Casado",
      direccion: "Los Aromos 445",
      comuna: "San Miguel",
      telefono: "+56941234567",
      email: "pedro.araya@eltornillo.cl",
      afp: "Habitat",
      salud: "FONASA",
      tasaSalud: 0.07,
      fechaIngreso: new Date("2020-03-01"),
      cargo: "Jefe de Bodega",
      sueldo: 1100000,
      tipo: "INDEFINIDO" as const,
    },
    {
      rut: "178901234",
      nombre: "Claudia",
      apellidoPaterno: "Morales",
      apellidoMaterno: "Vega",
      fechaNacimiento: new Date("1992-07-15"),
      sexo: "F",
      estadoCivil: "Soltera",
      direccion: "Av. La Florida 3210",
      comuna: "La Florida",
      telefono: "+56952345678",
      email: "claudia.morales@eltornillo.cl",
      afp: "ProVida",
      salud: "FONASA",
      tasaSalud: 0.07,
      fechaIngreso: new Date("2022-06-01"),
      cargo: "Cajera",
      sueldo: 650000,
      tipo: "INDEFINIDO" as const,
    },
    {
      rut: "189012345",
      nombre: "Andrés",
      apellidoPaterno: "Soto",
      apellidoMaterno: "Muñoz",
      fechaNacimiento: new Date("1995-01-10"),
      sexo: "M",
      estadoCivil: "Soltero",
      direccion: "Pasaje Las Rosas 78",
      comuna: "Puente Alto",
      telefono: "+56963456789",
      email: "andres.soto@eltornillo.cl",
      afp: "Modelo",
      salud: "FONASA",
      tasaSalud: 0.07,
      fechaIngreso: new Date("2023-09-15"),
      cargo: "Vendedor",
      sueldo: 600000,
      tipo: "INDEFINIDO" as const,
    },
    {
      rut: "190123456",
      nombre: "Francisca",
      apellidoPaterno: "Díaz",
      apellidoMaterno: "Rojas",
      fechaNacimiento: new Date("1990-11-28"),
      sexo: "F",
      estadoCivil: "Casada",
      direccion: "Calle Larga 122",
      comuna: "Maipú",
      telefono: "+56974567890",
      email: "francisca.diaz@eltornillo.cl",
      afp: "Capital",
      salud: "ISAPRE",
      tasaSalud: 0.084,
      fechaIngreso: new Date("2021-01-10"),
      cargo: "Contadora",
      sueldo: 1250000,
      tipo: "INDEFINIDO" as const,
    },
    {
      rut: "201234567",
      nombre: "Miguel",
      apellidoPaterno: "Torres",
      apellidoMaterno: "Figueroa",
      fechaNacimiento: new Date("1998-05-05"),
      sexo: "M",
      estadoCivil: "Soltero",
      direccion: "Villa Los Héroes 56",
      comuna: "San Bernardo",
      telefono: "+56985678901",
      email: "miguel.torres@eltornillo.cl",
      afp: "PlanVital",
      salud: "FONASA",
      tasaSalud: 0.07,
      fechaIngreso: new Date("2024-08-01"),
      cargo: "Bodeguero",
      sueldo: 550000,
      tipo: "INDEFINIDO" as const,
    },
    {
      rut: "212345678",
      nombre: "Valentina",
      apellidoPaterno: "Reyes",
      apellidoMaterno: "Castillo",
      fechaNacimiento: new Date("2000-09-18"),
      sexo: "F",
      estadoCivil: "Soltera",
      direccion: "Av. Walker Martínez 890",
      comuna: "La Florida",
      telefono: "+56996789012",
      email: "valentina.reyes@eltornillo.cl",
      afp: "Uno",
      salud: "FONASA",
      tasaSalud: 0.07,
      fechaIngreso: new Date("2025-06-01"),
      cargo: "Vendedora",
      sueldo: 539000,
      tipo: "PLAZO_FIJO" as const,
      fechaTermino: new Date("2026-05-31"),
    },
    {
      rut: "223456789",
      nombre: "Ricardo",
      apellidoPaterno: "Martínez",
      apellidoMaterno: "Paredes",
      fechaNacimiento: new Date("1985-12-03"),
      sexo: "M",
      estadoCivil: "Casado",
      direccion: "Calle Uno 234",
      comuna: "Cerrillos",
      telefono: "+56907890123",
      email: "ricardo.martinez@eltornillo.cl",
      afp: "Cuprum",
      salud: "FONASA",
      tasaSalud: 0.07,
      fechaIngreso: new Date("2019-04-01"),
      cargo: "Maestro Eléctrico",
      sueldo: 900000,
      tipo: "INDEFINIDO" as const,
    },
    {
      rut: "234567890",
      nombre: "Camila",
      apellidoPaterno: "Herrera",
      apellidoMaterno: "González",
      fechaNacimiento: new Date("1993-06-20"),
      sexo: "F",
      estadoCivil: "Soltera",
      direccion: "Paseo Bulnes 555",
      comuna: "Santiago",
      telefono: "+56918901234",
      email: "camila.herrera@eltornillo.cl",
      afp: "Habitat",
      salud: "FONASA",
      tasaSalud: 0.07,
      fechaIngreso: new Date("2025-01-15"),
      cargo: "Asistente Administrativa",
      sueldo: 580000,
      tipo: "INDEFINIDO" as const,
      // This worker will be "desvinculada" (finiquito)
      desvinculada: true,
    },
  ];

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const trabajadores: any[] = [];
  for (const td of trabajadoresData) {
    const t = await prisma.trabajador.create({
      data: {
        empresaId: empresa.id,
        rut: td.rut,
        nombre: td.nombre,
        apellidoPaterno: td.apellidoPaterno,
        apellidoMaterno: td.apellidoMaterno,
        fechaNacimiento: td.fechaNacimiento,
        nacionalidad: "Chilena",
        sexo: td.sexo,
        estadoCivil: td.estadoCivil,
        direccion: td.direccion,
        comuna: td.comuna,
        telefono: td.telefono,
        email: td.email,
        afp: td.afp,
        salud: td.salud,
        tasaSalud: td.tasaSalud,
        estado: (td as { desvinculada?: boolean }).desvinculada ? "DESVINCULADO" : "ACTIVO",
        fechaIngreso: td.fechaIngreso,
      },
    });
    trabajadores.push({ ...t, _meta: td });
  }

  // ============================================
  // CONTRATOS
  // ============================================
  console.log("4. Creando contratos...");

  for (let i = 0; i < trabajadores.length; i++) {
    const t = trabajadores[i];
    const td = trabajadoresData[i];
    const isDesvinculada = (td as { desvinculada?: boolean }).desvinculada;

    await prisma.contrato.create({
      data: {
        empresaId: empresa.id,
        trabajadorId: t.id,
        tipo: td.tipo,
        fechaInicio: td.fechaIngreso,
        fechaTermino: (td as { fechaTermino?: Date }).fechaTermino || null,
        sueldoBase: td.sueldo,
        gratificacion: true,
        jornadaTipo: "COMPLETA",
        horasSemanales: 44,
        distribucionDias: 5,
        cargo: td.cargo,
        funciones: `Funciones de ${td.cargo.toLowerCase()}`,
        lugarTrabajo: "Av. Matta 2580, Santiago",
        estado: isDesvinculada ? "TERMINADO" : "VIGENTE",
        fechaEscrituracion: td.fechaIngreso,
      },
    });
  }

  // Worker user (Claudia Morales gets portal access)
  const workerPw = await bcrypt.hash("Worker2026!", 12);
  const workerUser = await prisma.user.create({
    data: {
      email: "claudia@eltornillo.cl",
      passwordHash: workerPw,
      nombre: "Claudia Morales",
      role: "WORKER",
      empresaId: empresa.id,
      trabajadorId: trabajadores[1].id, // Claudia
    },
  });

  // ============================================
  // LIQUIDACIONES (3 meses, usando motor legal real)
  // ============================================
  console.log("5. Generando liquidaciones (3 meses)...");

  const activeTrabajadores = trabajadores.filter(
    (t) => !(trabajadoresData[trabajadores.indexOf(t)] as { desvinculada?: boolean }).desvinculada
  );

  for (const periodo of PERIODOS) {
    for (const t of activeTrabajadores) {
      const td = trabajadoresData[trabajadores.indexOf(t)];
      const esPlazoFijo = td.tipo !== "INDEFINIDO";

      // Random horas extra (0-12 per month)
      const horasExtra = Math.floor(Math.random() * 13);

      const input: LiquidacionInput = {
        sueldoBase: td.sueldo,
        gratificacion: true,
        sistemaGratificacion: "ART50",
        horasExtra,
        horasSemanales: 44,
        bonos: 0,
        otrosHaberes: 0,
        afp: td.afp,
        salud: td.salud,
        tasaSalud: td.tasaSalud,
        tipoContrato: td.tipo,
        tasaMutual: 0.0095,
      };

      const tasas: TasasCalculo = {
        ...TASAS_BASE,
        tasaComision: AFP_COMISIONES[td.afp] ?? 0.0058,
        esPlazoFijoOFaena: esPlazoFijo,
        tasaCesantiaEmp: esPlazoFijo ? 0.03 : 0.024,
      };

      const resultado = ejecutarCalculo(input, tasas);

      await prisma.liquidacion.create({
        data: {
          empresaId: empresa.id,
          trabajadorId: t.id,
          periodo,
          sueldoBase: resultado.sueldoBase,
          gratificacion: resultado.gratificacion,
          horasExtra: resultado.horasExtra,
          bonos: resultado.bonos,
          otrosHaberes: resultado.otrosHaberes,
          totalHaberes: resultado.totalHaberes,
          afp: resultado.afp,
          comisionAfp: resultado.comisionAfp,
          salud: resultado.salud,
          cesantiaTrab: resultado.cesantiaTrab,
          impuestoRenta: resultado.impuestoRenta,
          otrosDescuentos: resultado.otrosDescuentos,
          totalDescuentos: resultado.totalDescuentos,
          liquido: resultado.liquido,
          sis: resultado.sis,
          cesantiaEmp: resultado.cesantiaEmp,
          mutual: resultado.mutual,
          aporteReforma: resultado.aporteReforma,
          totalCostoEmp: resultado.totalCostoEmp,
          verificado: true,
          estado: periodo === "2026-02" ? "BORRADOR" : "PAGADA",
          detalleCalculo: resultado.detalle as object,
        },
      });
    }
    console.log(`   ✓ ${periodo}: ${activeTrabajadores.length} liquidaciones`);
  }

  // ============================================
  // COTIZACIONES (meses anteriores)
  // ============================================
  console.log("6. Creando cotizaciones...");

  for (const periodo of ["2025-12", "2026-01"]) {
    const liquidacionesPeriodo = await prisma.liquidacion.findMany({
      where: { empresaId: empresa.id, periodo },
    });

    for (const liq of liquidacionesPeriodo) {
      await prisma.cotizacion.create({
        data: {
          empresaId: empresa.id,
          trabajadorId: liq.trabajadorId,
          liquidacionId: liq.id,
          periodo,
          rentaImponible: Number(liq.totalHaberes),
          afpTrabajador: Number(liq.afp),
          comisionAfp: Number(liq.comisionAfp),
          salud: Number(liq.salud),
          cesantiaTrab: Number(liq.cesantiaTrab),
          cesantiaEmp: Number(liq.cesantiaEmp),
          sis: Number(liq.sis),
          mutual: Number(liq.mutual),
          aporteReforma: Number(liq.aporteReforma),
          estadoPrevired: periodo === "2026-01" ? "PENDIENTE" : "PAGADA",
          fechaPago: periodo === "2025-12" ? new Date("2026-01-10") : undefined,
        },
      });
    }
  }

  // ============================================
  // ASISTENCIA (últimos 3 meses)
  // ============================================
  console.log("7. Creando registros de asistencia...");

  let totalAsistencias = 0;
  for (const periodo of PERIODOS) {
    const [anio, mes] = periodo.split("-").map(Number);
    const diasMes = new Date(anio, mes, 0).getDate();
    const hoy = new Date();

    for (const t of activeTrabajadores) {
      for (let d = 1; d <= diasMes; d++) {
        const fecha = new Date(anio, mes - 1, d);
        if (fecha > hoy) continue;

        const diaSemana = fecha.getDay();
        if (diaSemana === 0 || diaSemana === 6) continue; // skip weekends

        // 5% chance of absence
        if (Math.random() < 0.05) continue;

        // Random entry time (7:50 - 8:40)
        const entradaMinutos = 470 + Math.floor(Math.random() * 50);
        const entrada = new Date(fecha);
        entrada.setHours(Math.floor(entradaMinutos / 60), entradaMinutos % 60, 0, 0);

        // Random exit time (17:30 - 19:00)
        const salidaMinutos = 1050 + Math.floor(Math.random() * 90);
        const salida = new Date(fecha);
        salida.setHours(Math.floor(salidaMinutos / 60), salidaMinutos % 60, 0, 0);

        const horasTrabajadas = (salida.getTime() - entrada.getTime()) / (1000 * 60 * 60) - 0.5; // minus colación
        const horasOrdinarias = Math.min(horasTrabajadas, 8.8); // 44/5
        const horasExtra = Math.max(0, horasTrabajadas - 8.8);

        await prisma.asistencia.create({
          data: {
            empresaId: empresa.id,
            trabajadorId: t.id,
            fecha,
            entrada,
            salida,
            horasOrdinarias: Math.round(horasOrdinarias * 100) / 100,
            horasExtra: Math.round(horasExtra * 100) / 100,
            tipoDia: "LABORAL",
          },
        });
        totalAsistencias++;
      }
    }
  }
  console.log(`   ✓ ${totalAsistencias} registros de asistencia`);

  // ============================================
  // VACACIONES
  // ============================================
  console.log("8. Creando vacaciones...");

  // Pedro Araya: 5 días aprobadas en diciembre
  await prisma.vacacion.create({
    data: {
      empresaId: empresa.id,
      trabajadorId: trabajadores[0].id, // Pedro
      fechaDesde: new Date("2025-12-22"),
      fechaHasta: new Date("2025-12-26"),
      diasHabiles: 5,
      estado: "APROBADA",
      aprobadoPor: ownerUser.id,
    },
  });

  // Ricardo Martínez: 10 días aprobadas en enero
  await prisma.vacacion.create({
    data: {
      empresaId: empresa.id,
      trabajadorId: trabajadores[6].id, // Ricardo
      fechaDesde: new Date("2026-01-12"),
      fechaHasta: new Date("2026-01-23"),
      diasHabiles: 10,
      estado: "APROBADA",
      aprobadoPor: ownerUser.id,
    },
  });

  // Andrés Soto: solicitud pendiente
  await prisma.vacacion.create({
    data: {
      empresaId: empresa.id,
      trabajadorId: trabajadores[2].id, // Andrés
      fechaDesde: new Date("2026-04-06"),
      fechaHasta: new Date("2026-04-17"),
      diasHabiles: 10,
      estado: "PENDIENTE",
      observacion: "Viaje familiar planificado",
    },
  });

  // ============================================
  // PERMISOS
  // ============================================
  console.log("9. Creando permisos...");

  // Francisca Díaz: permiso matrimonio (5 días con goce)
  await prisma.permiso.create({
    data: {
      empresaId: empresa.id,
      trabajadorId: trabajadores[3].id, // Francisca
      tipo: "MATRIMONIO",
      fecha: new Date("2026-02-10"),
      dias: 5,
      conGoce: true,
      estado: "APROBADA",
    },
  });

  // Miguel Torres: permiso por fallecimiento familiar
  await prisma.permiso.create({
    data: {
      empresaId: empresa.id,
      trabajadorId: trabajadores[4].id, // Miguel
      tipo: "FALLECIMIENTO",
      fecha: new Date("2026-01-20"),
      dias: 7,
      conGoce: true,
      estado: "APROBADA",
    },
  });

  // ============================================
  // DENUNCIA LEY KARIN
  // ============================================
  console.log("10. Creando denuncia Ley Karin...");

  await prisma.denunciaKarin.create({
    data: {
      empresaId: empresa.id,
      tipoAcoso: "LABORAL",
      descripcion: "Situación de presión indebida y trato desconsiderado por parte de un supervisor temporal durante diciembre 2025.",
      anonima: true,
      estado: "EN_INVESTIGACION",
      fecha: new Date("2026-01-05"),
    },
  });

  // ============================================
  // FINIQUITO (Camila Herrera)
  // ============================================
  console.log("11. Creando finiquito...");

  const camilaIdx = 7; // last worker
  const camilaTd = trabajadoresData[camilaIdx];

  const vacProp = Math.round((410 / 365) * 15 * (camilaTd.sueldo / 30));
  const gratProp = Math.round(camilaTd.sueldo * 0.25 * (2 / 12));
  const totalFiniquito = vacProp + gratProp;

  await prisma.finiquito.create({
    data: {
      empresaId: empresa.id,
      trabajadorId: trabajadores[camilaIdx].id,
      causal: "RENUNCIA",
      fechaTermino: new Date("2026-02-28"),
      indemnizacionAnos: 0,
      indemnizacionAviso: 0,
      vacacionesProp: vacProp,
      remuneracionesPend: 0,
      gratificacionProp: gratProp,
      otrosMontos: 0,
      total: totalFiniquito,
      estado: "BORRADOR",
    },
  });

  // ============================================
  // DOCUMENTOS (RIOHS + Protocolo Karin)
  // ============================================
  console.log("12. Creando documentos...");

  await prisma.documento.create({
    data: {
      empresaId: empresa.id,
      tipo: "RIOHS",
      nombre: "Reglamento Interno - Ferretería El Tornillo Ltda.",
      url: "generated-client-side",
    },
  });

  await prisma.documento.create({
    data: {
      empresaId: empresa.id,
      tipo: "PROTOCOLO_KARIN",
      nombre: "Protocolo Prevención Acoso - Ley 21.643",
      url: "generated-client-side",
    },
  });

  // ============================================
  // SUMMARY
  // ============================================
  console.log("\n==========================================");
  console.log("✅ Seed demo completado!");
  console.log("==========================================");
  console.log(`\nEmpresa: ${empresa.razonSocial}`);
  console.log(`RUT: 76.543.210-9`);
  console.log(`Trabajadores: ${trabajadores.length} (${activeTrabajadores.length} activos)`);
  console.log(`Liquidaciones: ${PERIODOS.length * activeTrabajadores.length}`);
  console.log(`Cotizaciones: ${2 * activeTrabajadores.length}`);
  console.log(`Asistencia: ${totalAsistencias} registros`);
  console.log(`Vacaciones: 3 (2 aprobadas, 1 pendiente)`);
  console.log(`Permisos: 2`);
  console.log(`Denuncia Karin: 1 (en investigación)`);
  console.log(`Finiquito: 1 (Camila Herrera)`);
  console.log(`Documentos: 2 (RIOHS + Protocolo Karin)`);
  console.log(`\nCredenciales:`);
  console.log(`  OWNER: roberto@eltornillo.cl / Tornillo2026!`);
  console.log(`  ADMIN: admin@eltornillo.cl / Admin2026!`);
  console.log(`  WORKER: claudia@eltornillo.cl / Worker2026!`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
