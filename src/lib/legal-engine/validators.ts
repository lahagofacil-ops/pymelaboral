/**
 * Doble cálculo y verificación de liquidaciones.
 * Ejecuta dos cálculos independientes y compara resultados.
 * Si difieren en más de $1, rechaza la liquidación.
 */

import { getReglaVigente, getComisionAfp } from "./index";
import { REGLA_KEYS } from "./rates";
import {
  type LiquidacionInput,
  type LiquidacionResult,
} from "./calculator-offline";
import { calcularLiquidacion } from "./calculator";

export interface VerificacionResultado {
  valido: boolean;
  diferencia: number;
  resultadoPrincipal: LiquidacionResult;
  resultadoVerificacion: LiquidacionResult;
  detallesDiferencias?: string[];
}

/**
 * Ejecuta el cálculo por dos caminos independientes y compara.
 */
export async function verificarLiquidacion(
  input: LiquidacionInput
): Promise<VerificacionResultado> {
  // Camino 1: función principal (calculator.ts)
  const resultado1 = await calcularLiquidacion(input);

  // Camino 2: cálculo independiente
  const resultado2 = await calcularLiquidacionVerificacion(input);

  // Comparar campos numéricos
  const campos: (keyof LiquidacionResult)[] = [
    "sueldoBase",
    "gratificacion",
    "horasExtra",
    "totalHaberes",
    "afp",
    "comisionAfp",
    "salud",
    "cesantiaTrab",
    "impuestoRenta",
    "totalDescuentos",
    "liquido",
    "sis",
    "cesantiaEmp",
    "mutual",
    "aporteReforma",
    "totalCostoEmp",
  ];

  const diferencias: string[] = [];
  let maxDiferencia = 0;

  for (const campo of campos) {
    const v1 = resultado1[campo] as number;
    const v2 = resultado2[campo] as number;
    const diff = Math.abs(v1 - v2);
    if (diff > 1) {
      diferencias.push(
        `${campo}: principal=$${v1} vs verificación=$${v2} (diff=$${diff})`
      );
    }
    if (diff > maxDiferencia) maxDiferencia = diff;
  }

  return {
    valido: diferencias.length === 0,
    diferencia: maxDiferencia,
    resultadoPrincipal: resultado1,
    resultadoVerificacion: resultado2,
    detallesDiferencias: diferencias.length > 0 ? diferencias : undefined,
  };
}

// ============================================
// Tabla de impuesto 2da categoría (independiente)
// ============================================
const TRAMOS_IMPUESTO_V2 = [
  { limInf: 0, limSup: 13.5, tasa: 0, rebaja: 0 },
  { limInf: 13.5, limSup: 30, tasa: 0.04, rebaja: 0.54 },
  { limInf: 30, limSup: 50, tasa: 0.08, rebaja: 1.74 },
  { limInf: 50, limSup: 70, tasa: 0.135, rebaja: 4.49 },
  { limInf: 70, limSup: 90, tasa: 0.23, rebaja: 11.14 },
  { limInf: 90, limSup: 120, tasa: 0.304, rebaja: 17.8 },
  { limInf: 120, limSup: 310, tasa: 0.35, rebaja: 23.32 },
  { limInf: 310, limSup: Infinity, tasa: 0.4, rebaja: 38.82 },
];

const UTM_VERIFICACION = 68034;

function impuestoSegundaCategoria(baseTributable: number): number {
  if (baseTributable <= 0) return 0;
  const enUtm = baseTributable / UTM_VERIFICACION;

  for (const tramo of TRAMOS_IMPUESTO_V2) {
    if (enUtm > tramo.limInf && enUtm <= tramo.limSup) {
      const imp = baseTributable * tramo.tasa - tramo.rebaja * UTM_VERIFICACION;
      return Math.max(0, Math.round(imp));
    }
  }

  const ultimo = TRAMOS_IMPUESTO_V2[TRAMOS_IMPUESTO_V2.length - 1];
  return Math.max(
    0,
    Math.round(baseTributable * ultimo.tasa - ultimo.rebaja * UTM_VERIFICACION)
  );
}

/**
 * Cálculo independiente para verificación.
 * Implementa las mismas fórmulas con código completamente separado.
 * NO importa ni reutiliza funciones de calculator.ts o calculator-offline.ts.
 */
async function calcularLiquidacionVerificacion(
  input: LiquidacionInput
): Promise<LiquidacionResult> {
  // Obtener tasas directamente de la DB
  const [
    tasaAfpObl,
    comisionAfp,
    tasaFonasa,
    tasaSis,
    tasaCesantiaTr,
    sueldoMin,
    recargoHE,
  ] = await Promise.all([
    getReglaVigente(REGLA_KEYS.TASA_AFP_OBLIGATORIA),
    getComisionAfp(input.afp),
    getReglaVigente(REGLA_KEYS.TASA_SALUD_FONASA),
    getReglaVigente(REGLA_KEYS.TASA_SIS),
    getReglaVigente(REGLA_KEYS.TASA_CESANTIA_TRABAJADOR),
    getReglaVigente(REGLA_KEYS.SUELDO_MINIMO),
    getReglaVigente(REGLA_KEYS.RECARGO_HORA_EXTRA),
  ]);

  const esPFoOF =
    input.tipoContrato === "PLAZO_FIJO" || input.tipoContrato === "OBRA_FAENA";

  const claveEmp = esPFoOF
    ? REGLA_KEYS.TASA_CESANTIA_EMPLEADOR_PLAZO_FIJO
    : REGLA_KEYS.TASA_CESANTIA_EMPLEADOR_INDEFINIDO;
  const tasaCesantiaEmpl = await getReglaVigente(claveEmp);

  const topeAfpUF = await getReglaVigente(REGLA_KEYS.TOPE_IMPONIBLE_AFP_UF);
  const topeCesUF = await getReglaVigente(REGLA_KEYS.TOPE_IMPONIBLE_CESANTIA_UF);

  let tasaReformaV = 0;
  try {
    tasaReformaV = await getReglaVigente(REGLA_KEYS.TASA_APORTE_REFORMA);
  } catch {
    // Si no existe
  }

  const uf = 38700;
  const topeAfp = topeAfpUF * uf;
  const topeCes = topeCesUF * uf;

  // --- Cálculo paso a paso ---

  // 1. Gratificación
  let grat = 0;
  if (input.gratificacion) {
    if (input.sistemaGratificacion === "ART50") {
      const pct25 = input.sueldoBase * 0.25;
      const topeGrat = (4.75 * sueldoMin) / 12;
      grat = pct25 < topeGrat ? pct25 : topeGrat;
    } else {
      grat = input.sueldoBase * 0.3;
    }
  }
  grat = Math.round(grat);

  // 2. Horas extra
  const valorHoraNorm = input.sueldoBase / (input.horasSemanales * 4.33);
  const horasExtraVal = Math.round(input.horasExtra * valorHoraNorm * recargoHE);

  // 3. Total haberes
  const totHab = Math.round(
    input.sueldoBase + grat + horasExtraVal + input.bonos + input.otrosHaberes
  );

  // 4. Bases imponibles
  const baseImpAfp = totHab < topeAfp ? totHab : topeAfp;
  const baseImpCes = totHab < topeCes ? totHab : topeCes;

  // 5. Descuentos
  const descAfp = Math.round(baseImpAfp * tasaAfpObl);
  const descComision = Math.round(baseImpAfp * comisionAfp);
  const tSalud = input.salud === "FONASA" ? tasaFonasa : input.tasaSalud;
  const descSalud = Math.round(baseImpAfp * tSalud);
  const descCesantia = esPFoOF ? 0 : Math.round(baseImpCes * tasaCesantiaTr);

  // 6. Impuesto
  const baseTrib = totHab - descAfp - descComision - descSalud - descCesantia;
  const impRenta = impuestoSegundaCategoria(baseTrib);

  // 7. Totales
  const totDesc = descAfp + descComision + descSalud + descCesantia + impRenta;
  const liquido = Math.round(totHab - totDesc);

  // 8. Costo empleador
  const empSis = Math.round(baseImpAfp * tasaSis);
  const empCes = Math.round(baseImpCes * tasaCesantiaEmpl);
  const empMut = Math.round(baseImpAfp * input.tasaMutual);
  const empRef = Math.round(baseImpAfp * tasaReformaV);
  const totCostoEmp = empSis + empCes + empMut + empRef;

  return {
    sueldoBase: input.sueldoBase,
    gratificacion: grat,
    horasExtra: horasExtraVal,
    bonos: input.bonos,
    otrosHaberes: input.otrosHaberes,
    totalHaberes: totHab,
    afp: descAfp,
    comisionAfp: descComision,
    salud: descSalud,
    cesantiaTrab: descCesantia,
    impuestoRenta: impRenta,
    otrosDescuentos: 0,
    totalDescuentos: totDesc,
    liquido,
    sis: empSis,
    cesantiaEmp: empCes,
    mutual: empMut,
    aporteReforma: empRef,
    totalCostoEmp: totCostoEmp,
    detalle: {
      rentaImponible: totHab,
      rentaImponibleAfp: baseImpAfp,
      rentaImponibleCesantia: baseImpCes,
      topeAfp,
      topeCesantia: topeCes,
      tasaAfp: tasaAfpObl,
      tasaComision: comisionAfp,
      tasaSalud: tSalud,
      tasaCesantiaTrab: esPFoOF ? 0 : tasaCesantiaTr,
      tasaCesantiaEmp: tasaCesantiaEmpl,
      tasaSis,
      tasaMutual: input.tasaMutual,
      tasaReforma: tasaReformaV,
      baseImponible: totHab,
    },
  };
}
