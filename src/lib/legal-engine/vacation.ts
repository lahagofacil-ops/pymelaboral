/**
 * Cálculo de vacaciones según Código del Trabajo (Art. 67-76).
 *
 * Reglas:
 * - 15 días hábiles por año trabajado completo
 * - Proporcional si menos de 1 año: (meses trabajados / 12) * 15
 * - Progresivas: +1 día cada 3 años después de 10 años totales
 * - No se cuentan sábados, domingos ni feriados como hábiles
 * - Son irrenunciables (no se pagan salvo al término)
 * - Regiones Magallanes, Aysén, Palena: 20 días hábiles
 * - Se pueden acumular máximo 2 períodos
 */

import { calcularDiasHabiles } from "./attendance";

export interface CalculoVacaciones {
  diasBase: number;
  diasProgresivos: number;
  diasTotalesAnuales: number;
  diasTomados: number;
  diasPendientes: number;
  diasAcumulados: number;
  fechaProximoPeriodo: Date;
  antiguedadAnos: number;
  antiguedadMeses: number;
  esProporcional: boolean;
  diasProporcionales: number;
}

interface VacacionTomada {
  fechaDesde: Date;
  fechaHasta: Date;
  diasHabiles: number;
  estado: string;
}

const REGIONES_ESPECIALES = [
  "Magallanes",
  "Aysén",
  "Palena",
  "Magallanes y de la Antártica Chilena",
  "Aysén del General Carlos Ibáñez del Campo",
];

/**
 * Calcula las vacaciones de un trabajador.
 */
export function calcularVacaciones(
  fechaIngreso: Date,
  vacacionesTomadas: VacacionTomada[],
  region?: string
): CalculoVacaciones {
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const ingreso = new Date(fechaIngreso);
  ingreso.setHours(0, 0, 0, 0);

  // Antigüedad
  let antiguedadAnos = hoy.getFullYear() - ingreso.getFullYear();
  const m = hoy.getMonth() - ingreso.getMonth();
  if (m < 0 || (m === 0 && hoy.getDate() < ingreso.getDate())) {
    antiguedadAnos--;
  }
  antiguedadAnos = Math.max(0, antiguedadAnos);

  // Meses totales
  let antiguedadMeses =
    (hoy.getFullYear() - ingreso.getFullYear()) * 12 +
    (hoy.getMonth() - ingreso.getMonth());
  if (hoy.getDate() < ingreso.getDate()) antiguedadMeses--;
  antiguedadMeses = Math.max(0, antiguedadMeses);

  // Días base
  const esRegionEspecial = region
    ? REGIONES_ESPECIALES.some((r) =>
        region.toLowerCase().includes(r.toLowerCase())
      )
    : false;
  const diasBase = esRegionEspecial ? 20 : 15;

  // Días progresivos: +1 por cada 3 años después de 10 años
  let diasProgresivos = 0;
  if (antiguedadAnos >= 13) {
    diasProgresivos = Math.floor((antiguedadAnos - 10) / 3);
  }

  const diasTotalesAnuales = diasBase + diasProgresivos;

  // Proporcional si menos de 1 año
  const esProporcional = antiguedadAnos < 1;
  const diasProporcionales = esProporcional
    ? Math.round((antiguedadMeses / 12) * diasBase * 100) / 100
    : 0;

  // Contar vacaciones tomadas (solo aprobadas)
  const aprobadas = vacacionesTomadas.filter((v) => v.estado === "APROBADA");
  const diasTomados = aprobadas.reduce((sum, v) => sum + v.diasHabiles, 0);

  // Calcular acumulados (máx 2 períodos)
  const periodosCompletos = antiguedadAnos;
  const totalDisponible = Math.min(periodosCompletos, 2) * diasTotalesAnuales;
  const diasAcumulados = Math.max(
    0,
    totalDisponible - diasTomados - diasTotalesAnuales
  );

  // Días pendientes
  const diasPendientes = esProporcional
    ? Math.max(0, Math.round(diasProporcionales - diasTomados))
    : Math.max(0, diasTotalesAnuales + diasAcumulados - diasTomados);

  // Próximo período
  const fechaProximoPeriodo = new Date(ingreso);
  fechaProximoPeriodo.setFullYear(
    ingreso.getFullYear() + antiguedadAnos + 1
  );

  return {
    diasBase,
    diasProgresivos,
    diasTotalesAnuales,
    diasTomados,
    diasPendientes,
    diasAcumulados: Math.max(0, diasAcumulados),
    fechaProximoPeriodo,
    antiguedadAnos,
    antiguedadMeses,
    esProporcional,
    diasProporcionales,
  };
}

/**
 * Calcula vacaciones proporcionales al término del contrato (para finiquito).
 */
export function calcularVacacionesProporcionales(
  fechaIngreso: Date,
  fechaTermino: Date,
  vacacionesTomadas: VacacionTomada[],
  sueldoDiario: number,
  region?: string
): {
  diasProporcionales: number;
  diasPendientesAnteriores: number;
  totalDias: number;
  montoPagar: number;
} {
  const ingreso = new Date(fechaIngreso);
  ingreso.setHours(0, 0, 0, 0);
  const termino = new Date(fechaTermino);
  termino.setHours(0, 0, 0, 0);

  const esRegionEspecial = region
    ? REGIONES_ESPECIALES.some((r) =>
        region.toLowerCase().includes(r.toLowerCase())
      )
    : false;
  const diasBase = esRegionEspecial ? 20 : 15;

  // Antigüedad completa
  let anosCompletos = termino.getFullYear() - ingreso.getFullYear();
  const m = termino.getMonth() - ingreso.getMonth();
  if (m < 0 || (m === 0 && termino.getDate() < ingreso.getDate())) {
    anosCompletos--;
  }
  anosCompletos = Math.max(0, anosCompletos);

  // Progresivos
  let diasProgresivos = 0;
  if (anosCompletos >= 13) {
    diasProgresivos = Math.floor((anosCompletos - 10) / 3);
  }
  const diasAnuales = diasBase + diasProgresivos;

  // Meses del período en curso (desde último aniversario)
  const ultimoAniversario = new Date(ingreso);
  ultimoAniversario.setFullYear(ingreso.getFullYear() + anosCompletos);
  let mesesPeriodoActual =
    (termino.getFullYear() - ultimoAniversario.getFullYear()) * 12 +
    (termino.getMonth() - ultimoAniversario.getMonth());
  if (termino.getDate() < ultimoAniversario.getDate()) mesesPeriodoActual--;
  mesesPeriodoActual = Math.max(0, mesesPeriodoActual);

  // Proporcional del período en curso
  const diasProporcionales =
    Math.round((mesesPeriodoActual / 12) * diasAnuales * 100) / 100;

  // Vacaciones tomadas
  const diasTomados = vacacionesTomadas
    .filter((v) => v.estado === "APROBADA")
    .reduce((sum, v) => sum + v.diasHabiles, 0);

  // Períodos anteriores pendientes
  const totalPeriodosAnteriores = anosCompletos * diasAnuales;
  const diasPendientesAnteriores = Math.max(
    0,
    totalPeriodosAnteriores - diasTomados
  );

  const totalDias =
    Math.round((diasPendientesAnteriores + diasProporcionales) * 100) / 100;
  const montoPagar = Math.round(totalDias * sueldoDiario);

  return {
    diasProporcionales,
    diasPendientesAnteriores,
    totalDias,
    montoPagar,
  };
}

/**
 * Info de permisos legales.
 */
export const PERMISOS_LEGALES = {
  MATRIMONIO: {
    dias: 5,
    conGoce: true,
    descripcion: "Permiso por matrimonio o AUC (Art. 207 bis CT)",
    irrenunciable: true,
  },
  NACIMIENTO_HIJO: {
    dias: 5,
    conGoce: true,
    descripcion: "Permiso por nacimiento de hijo (Art. 195 CT)",
    irrenunciable: true,
  },
  FALLECIMIENTO_CONYUGE_HIJO: {
    dias: 7,
    conGoce: true,
    descripcion:
      "Permiso por fallecimiento de cónyuge o hijo (Art. 66 CT)",
    irrenunciable: true,
  },
  FALLECIMIENTO_PADRE_HERMANO: {
    dias: 3,
    conGoce: true,
    descripcion:
      "Permiso por fallecimiento de padre o hermano (Art. 66 CT)",
    irrenunciable: true,
  },
  MUDANZA: {
    dias: 1,
    conGoce: true,
    descripcion: "Permiso por mudanza (Art. 53 bis CT, 1 vez al año)",
    irrenunciable: true,
  },
  EXAMEN_PREVENTIVO: {
    dias: 0.5,
    conGoce: true,
    descripcion:
      "Permiso para examen preventivo de salud (Art. 66 bis CT)",
    irrenunciable: true,
  },
  OTRO: {
    dias: 1,
    conGoce: false,
    descripcion: "Permiso según acuerdo entre las partes",
    irrenunciable: false,
  },
} as const;

export type TipoPermisoLegal = keyof typeof PERMISOS_LEGALES;
