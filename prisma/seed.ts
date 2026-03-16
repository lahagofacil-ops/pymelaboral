import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

const connectionString = process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/pymelaboral";
const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Seeding database...");

  // Clean existing data
  await prisma.auditLog.deleteMany();
  await prisma.cotizacion.deleteMany();
  await prisma.liquidacion.deleteMany();
  await prisma.asistencia.deleteMany();
  await prisma.vacacion.deleteMany();
  await prisma.permiso.deleteMany();
  await prisma.finiquito.deleteMany();
  await prisma.documento.deleteMany();
  await prisma.denunciaKarin.deleteMany();
  await prisma.contrato.deleteMany();
  await prisma.trabajador.deleteMany();
  await prisma.empresaSupervisora.deleteMany();
  await prisma.user.deleteMany();
  await prisma.empresa.deleteMany();
  await prisma.reglaLegal.deleteMany();
  await prisma.feriado.deleteMany();

  // ============================================
  // REGLAS LEGALES
  // ============================================
  console.log("Creating legal rules...");

  await prisma.reglaLegal.createMany({
    data: [
      { clave: "sueldo_minimo", valor: 539000, vigenciaDesde: new Date("2026-01-01"), fuente: "Ley vigente 2026" },
      { clave: "sueldo_minimo_menores", valor: 402082, vigenciaDesde: new Date("2026-01-01"), fuente: "Ley vigente 2026" },
      { clave: "tope_imponible_afp_uf", valor: 90, vigenciaDesde: new Date("2026-01-01") },
      { clave: "tope_imponible_cesantia_uf", valor: 135.2, vigenciaDesde: new Date("2026-01-01") },
      { clave: "tasa_afp_obligatoria", valor: 0.10, vigenciaDesde: new Date("2026-01-01") },
      { clave: "tasa_salud_fonasa", valor: 0.07, vigenciaDesde: new Date("2026-01-01") },
      { clave: "tasa_sis", valor: 0.0154, vigenciaDesde: new Date("2026-01-01") },
      { clave: "tasa_cesantia_trabajador", valor: 0.006, vigenciaDesde: new Date("2026-01-01") },
      { clave: "tasa_cesantia_empleador_indefinido", valor: 0.024, vigenciaDesde: new Date("2026-01-01") },
      { clave: "tasa_cesantia_empleador_plazo_fijo", valor: 0.03, vigenciaDesde: new Date("2026-01-01") },
      { clave: "tasa_mutual_base", valor: 0.0095, vigenciaDesde: new Date("2026-01-01") },
      { clave: "tasa_aporte_reforma", valor: 0.01, vigenciaDesde: new Date("2025-08-01") },
      { clave: "horas_semanales_max", valor: 44, vigenciaDesde: new Date("2024-04-26"), vigenciaHasta: new Date("2026-04-25"), fuente: "Ley 21.561" },
      { clave: "horas_semanales_max", valor: 42, vigenciaDesde: new Date("2026-04-26"), fuente: "Ley 21.561" },
      { clave: "recargo_hora_extra", valor: 1.5, vigenciaDesde: new Date("2026-01-01") },
      { clave: "dias_vacaciones_anuales", valor: 15, vigenciaDesde: new Date("2026-01-01") },
      { clave: "tope_indemnizacion_anos", valor: 11, vigenciaDesde: new Date("2026-01-01") },
      // AFP commissions
      { clave: "afp_uno", valor: 0.0046, vigenciaDesde: new Date("2026-01-01") },
      { clave: "afp_modelo", valor: 0.0058, vigenciaDesde: new Date("2026-01-01") },
      { clave: "afp_cuprum", valor: 0.0069, vigenciaDesde: new Date("2026-01-01") },
      { clave: "afp_planvital", valor: 0.0116, vigenciaDesde: new Date("2026-01-01") },
      { clave: "afp_capital", valor: 0.0125, vigenciaDesde: new Date("2026-01-01") },
      { clave: "afp_habitat", valor: 0.0127, vigenciaDesde: new Date("2026-01-01") },
      { clave: "afp_provida", valor: 0.0145, vigenciaDesde: new Date("2026-01-01") },
    ],
  });

  // ============================================
  // FERIADOS 2026
  // ============================================
  console.log("Creating holidays...");

  await prisma.feriado.createMany({
    data: [
      { fecha: new Date("2026-01-01"), nombre: "Año Nuevo", irrenunciable: true },
      { fecha: new Date("2026-04-03"), nombre: "Viernes Santo", irrenunciable: false },
      { fecha: new Date("2026-04-04"), nombre: "Sábado Santo", irrenunciable: false },
      { fecha: new Date("2026-05-01"), nombre: "Día del Trabajo", irrenunciable: true },
      { fecha: new Date("2026-05-21"), nombre: "Día de las Glorias Navales", irrenunciable: false },
      { fecha: new Date("2026-06-20"), nombre: "Día Nacional de los Pueblos Indígenas", irrenunciable: false },
      { fecha: new Date("2026-06-29"), nombre: "San Pedro y San Pablo", irrenunciable: false },
      { fecha: new Date("2026-07-16"), nombre: "Virgen del Carmen", irrenunciable: false },
      { fecha: new Date("2026-08-15"), nombre: "Asunción de la Virgen", irrenunciable: false },
      { fecha: new Date("2026-09-18"), nombre: "Fiestas Patrias", irrenunciable: true },
      { fecha: new Date("2026-09-19"), nombre: "Día de las Glorias del Ejército", irrenunciable: true },
      { fecha: new Date("2026-10-12"), nombre: "Día del Encuentro de Dos Mundos", irrenunciable: false },
      { fecha: new Date("2026-10-31"), nombre: "Día de las Iglesias Evangélicas", irrenunciable: false },
      { fecha: new Date("2026-11-01"), nombre: "Día de Todos los Santos", irrenunciable: false },
      { fecha: new Date("2026-12-08"), nombre: "Inmaculada Concepción", irrenunciable: false },
      { fecha: new Date("2026-12-25"), nombre: "Navidad", irrenunciable: true },
    ],
  });

  // ============================================
  // SUPER ADMIN
  // ============================================
  console.log("Creating super admin...");

  const adminPassword = await bcrypt.hash("AdminPyme2026!", 12);
  await prisma.user.create({
    data: {
      email: "admin@pymelaboral.cl",
      passwordHash: adminPassword,
      nombre: "Administrador PymeLaboral",
      role: "SUPER_ADMIN",
    },
  });

  // ============================================
  // DEMO EMPRESA + OWNER
  // ============================================
  console.log("Creating demo company...");

  const empresa = await prisma.empresa.create({
    data: {
      rut: "761234567",
      razonSocial: "Constructora Demo SpA",
      nombreFantasia: "Constructora Demo",
      giro: "Construcción de edificios",
      direccion: "Av. Providencia 1234, Of. 501",
      comuna: "Providencia",
      region: "Metropolitana",
      telefono: "+56912345678",
      email: "contacto@constructorademo.cl",
      mutualidad: "ACHS",
      tasaMutual: 0.0095,
      sistemaGratificacion: "ART50",
      plan: "STARTER",
    },
  });

  const demoPassword = await bcrypt.hash("Demo2026!", 12);
  await prisma.user.create({
    data: {
      email: "demo@demo.cl",
      passwordHash: demoPassword,
      nombre: "Juan Pérez",
      role: "OWNER",
      empresaId: empresa.id,
    },
  });

  // ============================================
  // SAMPLE WORKERS
  // ============================================
  console.log("Creating sample workers...");

  const worker1 = await prisma.trabajador.create({
    data: {
      empresaId: empresa.id,
      rut: "187654321",
      nombre: "María",
      apellidoPaterno: "González",
      apellidoMaterno: "Soto",
      fechaNacimiento: new Date("1990-05-15"),
      nacionalidad: "Chilena",
      sexo: "F",
      estadoCivil: "Soltera",
      direccion: "Los Leones 456",
      comuna: "Providencia",
      telefono: "+56987654321",
      email: "maria.gonzalez@demo.cl",
      afp: "Habitat",
      salud: "FONASA",
      tasaSalud: 0.07,
      estado: "ACTIVO",
      fechaIngreso: new Date("2024-03-01"),
    },
  });

  const worker2 = await prisma.trabajador.create({
    data: {
      empresaId: empresa.id,
      rut: "198765432",
      nombre: "Carlos",
      apellidoPaterno: "Muñoz",
      apellidoMaterno: "Reyes",
      fechaNacimiento: new Date("1985-11-20"),
      nacionalidad: "Chilena",
      sexo: "M",
      estadoCivil: "Casado",
      direccion: "Manuel Montt 789",
      comuna: "Providencia",
      telefono: "+56976543210",
      email: "carlos.munoz@demo.cl",
      afp: "Capital",
      salud: "FONASA",
      tasaSalud: 0.07,
      estado: "ACTIVO",
      fechaIngreso: new Date("2025-01-15"),
    },
  });

  // ============================================
  // SAMPLE CONTRACTS
  // ============================================
  console.log("Creating sample contracts...");

  await prisma.contrato.create({
    data: {
      empresaId: empresa.id,
      trabajadorId: worker1.id,
      tipo: "INDEFINIDO",
      fechaInicio: new Date("2024-03-01"),
      sueldoBase: 950000,
      gratificacion: true,
      jornadaTipo: "COMPLETA",
      horasSemanales: 44,
      distribucionDias: 5,
      cargo: "Jefa de Proyectos",
      funciones: "Coordinar y supervisar proyectos de construcción",
      lugarTrabajo: "Oficina central y obras en terreno",
      estado: "VIGENTE",
      fechaEscrituracion: new Date("2024-03-01"),
    },
  });

  await prisma.contrato.create({
    data: {
      empresaId: empresa.id,
      trabajadorId: worker2.id,
      tipo: "INDEFINIDO",
      fechaInicio: new Date("2025-01-15"),
      sueldoBase: 750000,
      gratificacion: true,
      jornadaTipo: "COMPLETA",
      horasSemanales: 44,
      distribucionDias: 5,
      cargo: "Maestro de Obra",
      funciones: "Ejecutar trabajos de albañilería y supervisar cuadrillas",
      lugarTrabajo: "Obras en terreno",
      estado: "VIGENTE",
      fechaEscrituracion: new Date("2025-01-15"),
    },
  });

  console.log("Seed completed successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
