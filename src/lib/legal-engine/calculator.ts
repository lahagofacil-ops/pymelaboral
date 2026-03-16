/**
 * Calculadora de liquidaciones — versión servidor (con acceso a DB).
 * Re-exporta tipos y la versión offline desde calculator-offline.ts
 */
import { getReglaVigente, getComisionAfp } from "./index";
import { REGLA_KEYS } from "./rates";
import {
  ejecutarCalculo,
  type LiquidacionInput,
  type LiquidacionResult,
} from "./calculator-offline";

// Re-export types and offline function
export type { LiquidacionInput, LiquidacionResult };
export { calcularLiquidacionOffline } from "./calculator-offline";

export async function calcularLiquidacion(
  input: LiquidacionInput
): Promise<LiquidacionResult> {
  const tasaAfpObligatoria = await getReglaVigente(REGLA_KEYS.TASA_AFP_OBLIGATORIA);
  const tasaComision = await getComisionAfp(input.afp);
  const tasaFonasa = await getReglaVigente(REGLA_KEYS.TASA_SALUD_FONASA);
  const tasaSis = await getReglaVigente(REGLA_KEYS.TASA_SIS);
  const tasaCesantiaTrab = await getReglaVigente(REGLA_KEYS.TASA_CESANTIA_TRABAJADOR);

  const esPlazoFijoOFaena =
    input.tipoContrato === "PLAZO_FIJO" || input.tipoContrato === "OBRA_FAENA";

  const claveCesantiaEmp = esPlazoFijoOFaena
    ? REGLA_KEYS.TASA_CESANTIA_EMPLEADOR_PLAZO_FIJO
    : REGLA_KEYS.TASA_CESANTIA_EMPLEADOR_INDEFINIDO;
  const tasaCesantiaEmp = await getReglaVigente(claveCesantiaEmp);

  const topeAfpUF = await getReglaVigente(REGLA_KEYS.TOPE_IMPONIBLE_AFP_UF);
  const topeCesantiaUF = await getReglaVigente(REGLA_KEYS.TOPE_IMPONIBLE_CESANTIA_UF);

  let tasaReforma = 0;
  try {
    tasaReforma = await getReglaVigente(REGLA_KEYS.TASA_APORTE_REFORMA);
  } catch {
    // Si no existe la regla
  }

  const recargoHoraExtra = await getReglaVigente(REGLA_KEYS.RECARGO_HORA_EXTRA);
  const sueldoMinimo = await getReglaVigente(REGLA_KEYS.SUELDO_MINIMO);
  const valorUF = 38700;

  return ejecutarCalculo(input, {
    tasaAfpObligatoria,
    tasaComision,
    tasaFonasa,
    tasaSis,
    tasaCesantiaTrab,
    tasaCesantiaEmp,
    tasaReforma,
    recargoHoraExtra,
    topeAfp: topeAfpUF * valorUF,
    topeCesantia: topeCesantiaUF * valorUF,
    sueldoMinimo,
    esPlazoFijoOFaena,
  });
}
