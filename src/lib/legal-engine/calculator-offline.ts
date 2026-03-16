/**
 * Versión offline de la calculadora de liquidaciones.
 * NO importa Prisma ni nada del servidor.
 * Usada por componentes del cliente (salary-preview, simulador).
 */

export interface LiquidacionInput {
  sueldoBase: number;
  gratificacion: boolean;
  sistemaGratificacion: "ART50" | "ART47";
  horasExtra: number;
  horasSemanales: number;
  bonos: number;
  otrosHaberes: number;
  afp: string;
  salud: string;
  tasaSalud: number;
  tipoContrato: "INDEFINIDO" | "PLAZO_FIJO" | "OBRA_FAENA" | "PART_TIME";
  tasaMutual: number;
}

export interface LiquidacionResult {
  sueldoBase: number;
  gratificacion: number;
  horasExtra: number;
  bonos: number;
  otrosHaberes: number;
  totalHaberes: number;
  afp: number;
  comisionAfp: number;
  salud: number;
  cesantiaTrab: number;
  impuestoRenta: number;
  otrosDescuentos: number;
  totalDescuentos: number;
  liquido: number;
  sis: number;
  cesantiaEmp: number;
  mutual: number;
  aporteReforma: number;
  totalCostoEmp: number;
  detalle: {
    rentaImponible: number;
    rentaImponibleAfp: number;
    rentaImponibleCesantia: number;
    topeAfp: number;
    topeCesantia: number;
    tasaAfp: number;
    tasaComision: number;
    tasaSalud: number;
    tasaCesantiaTrab: number;
    tasaCesantiaEmp: number;
    tasaSis: number;
    tasaMutual: number;
    tasaReforma: number;
    baseImponible: number;
  };
}

// Tabla de impuesto a la renta 2da categoría (SII)
const TRAMOS_IMPUESTO = [
  { desde: 0, hasta: 13.5, factor: 0, rebaja: 0 },
  { desde: 13.5, hasta: 30, factor: 0.04, rebaja: 0.54 },
  { desde: 30, hasta: 50, factor: 0.08, rebaja: 1.74 },
  { desde: 50, hasta: 70, factor: 0.135, rebaja: 4.49 },
  { desde: 70, hasta: 90, factor: 0.23, rebaja: 11.14 },
  { desde: 90, hasta: 120, factor: 0.304, rebaja: 17.8 },
  { desde: 120, hasta: 310, factor: 0.35, rebaja: 23.32 },
  { desde: 310, hasta: Infinity, factor: 0.4, rebaja: 38.82 },
];

const UTM_2026 = 68034;

export interface TasasCalculo {
  tasaAfpObligatoria: number;
  tasaComision: number;
  tasaFonasa: number;
  tasaSis: number;
  tasaCesantiaTrab: number;
  tasaCesantiaEmp: number;
  tasaReforma: number;
  recargoHoraExtra: number;
  topeAfp: number;
  topeCesantia: number;
  sueldoMinimo: number;
  esPlazoFijoOFaena: boolean;
}

export function ejecutarCalculo(
  input: LiquidacionInput,
  tasas: TasasCalculo
): LiquidacionResult {
  const sueldoBase = input.sueldoBase;

  let gratificacion = 0;
  if (input.gratificacion) {
    if (input.sistemaGratificacion === "ART50") {
      const topeGratificacion = (4.75 * tasas.sueldoMinimo) / 12;
      gratificacion = Math.min(sueldoBase * 0.25, topeGratificacion);
    } else {
      gratificacion = sueldoBase * 0.3;
    }
  }

  const valorHoraNormal = sueldoBase / (input.horasSemanales * 4.33);
  const horasExtraValor = Math.round(
    input.horasExtra * valorHoraNormal * tasas.recargoHoraExtra
  );

  const totalHaberes =
    sueldoBase + gratificacion + horasExtraValor + input.bonos + input.otrosHaberes;

  const baseImponible = totalHaberes;
  const rentaImponibleAfp = Math.min(baseImponible, tasas.topeAfp);
  const rentaImponibleCesantia = Math.min(baseImponible, tasas.topeCesantia);

  const afpObligatoria = Math.round(rentaImponibleAfp * tasas.tasaAfpObligatoria);
  const comisionAfp = Math.round(rentaImponibleAfp * tasas.tasaComision);

  const tasaSalud = input.salud === "FONASA" ? tasas.tasaFonasa : input.tasaSalud;
  const saludDescuento = Math.round(rentaImponibleAfp * tasaSalud);

  const cesantiaTrab = tasas.esPlazoFijoOFaena
    ? 0
    : Math.round(rentaImponibleCesantia * tasas.tasaCesantiaTrab);

  const baseTributable =
    totalHaberes - afpObligatoria - comisionAfp - saludDescuento - cesantiaTrab;
  const impuestoRenta = calcularImpuestoRenta(baseTributable, UTM_2026);

  const totalDescuentos =
    afpObligatoria + comisionAfp + saludDescuento + cesantiaTrab + impuestoRenta;
  const liquido = totalHaberes - totalDescuentos;

  const sis = Math.round(rentaImponibleAfp * tasas.tasaSis);
  const cesantiaEmp = Math.round(rentaImponibleCesantia * tasas.tasaCesantiaEmp);
  const mutual = Math.round(rentaImponibleAfp * input.tasaMutual);
  const aporteReforma = Math.round(rentaImponibleAfp * tasas.tasaReforma);
  const totalCostoEmp = sis + cesantiaEmp + mutual + aporteReforma;

  return {
    sueldoBase,
    gratificacion: Math.round(gratificacion),
    horasExtra: horasExtraValor,
    bonos: input.bonos,
    otrosHaberes: input.otrosHaberes,
    totalHaberes: Math.round(totalHaberes),
    afp: afpObligatoria,
    comisionAfp,
    salud: saludDescuento,
    cesantiaTrab,
    impuestoRenta,
    otrosDescuentos: 0,
    totalDescuentos,
    liquido: Math.round(liquido),
    sis,
    cesantiaEmp,
    mutual,
    aporteReforma,
    totalCostoEmp,
    detalle: {
      rentaImponible: baseImponible,
      rentaImponibleAfp,
      rentaImponibleCesantia,
      topeAfp: tasas.topeAfp,
      topeCesantia: tasas.topeCesantia,
      tasaAfp: tasas.tasaAfpObligatoria,
      tasaComision: tasas.tasaComision,
      tasaSalud,
      tasaCesantiaTrab: tasas.esPlazoFijoOFaena ? 0 : tasas.tasaCesantiaTrab,
      tasaCesantiaEmp: tasas.tasaCesantiaEmp,
      tasaSis: tasas.tasaSis,
      tasaMutual: input.tasaMutual,
      tasaReforma: tasas.tasaReforma,
      baseImponible,
    },
  };
}

function calcularImpuestoRenta(baseTributable: number, utm: number): number {
  if (baseTributable <= 0) return 0;
  const rentaEnUtm = baseTributable / utm;

  for (const tramo of TRAMOS_IMPUESTO) {
    if (rentaEnUtm > tramo.desde && rentaEnUtm <= tramo.hasta) {
      const impuesto = baseTributable * tramo.factor - tramo.rebaja * utm;
      return Math.max(0, Math.round(impuesto));
    }
  }

  const ultimo = TRAMOS_IMPUESTO[TRAMOS_IMPUESTO.length - 1];
  const impuesto = baseTributable * ultimo.factor - ultimo.rebaja * utm;
  return Math.max(0, Math.round(impuesto));
}

/**
 * Calcula liquidación sin conexión a DB.
 * Usa valores por defecto de las tasas 2026.
 */
export function calcularLiquidacionOffline(
  input: LiquidacionInput & {
    tasaAfp?: number;
    tasaComisionAfp?: number;
    sueldoMinimo?: number;
    valorUF?: number;
  }
): LiquidacionResult {
  const esPlazoFijoOFaena =
    input.tipoContrato === "PLAZO_FIJO" || input.tipoContrato === "OBRA_FAENA";
  const valorUF = input.valorUF ?? 38700;

  return ejecutarCalculo(input, {
    tasaAfpObligatoria: input.tasaAfp ?? 0.10,
    tasaComision: input.tasaComisionAfp ?? 0.0058,
    tasaFonasa: 0.07,
    tasaSis: 0.0154,
    tasaCesantiaTrab: 0.006,
    tasaCesantiaEmp: esPlazoFijoOFaena ? 0.03 : 0.024,
    tasaReforma: 0.01,
    recargoHoraExtra: 1.5,
    topeAfp: 90 * valorUF,
    topeCesantia: 135.2 * valorUF,
    sueldoMinimo: input.sueldoMinimo ?? 539000,
    esPlazoFijoOFaena,
  });
}
