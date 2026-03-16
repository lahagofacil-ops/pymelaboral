// Calculadora de cotizaciones previsionales - se implementará en Sprint 1

export interface CotizacionInput {
  rentaImponible: number;
  afp: string;
  salud: string;
  tasaSalud: number;
  tipoContrato: "INDEFINIDO" | "PLAZO_FIJO" | "OBRA_FAENA" | "PART_TIME";
  tasaMutual: number;
}

export interface CotizacionResult {
  afpTrabajador: number;
  comisionAfp: number;
  salud: number;
  cesantiaTrab: number;
  cesantiaEmp: number;
  sis: number;
  mutual: number;
  aporteReforma: number;
}

// TODO: Implementar en Sprint 1
export async function calcularCotizaciones(
  _input: CotizacionInput
): Promise<CotizacionResult> {
  throw new Error("Calculadora de cotizaciones pendiente de implementación");
}
