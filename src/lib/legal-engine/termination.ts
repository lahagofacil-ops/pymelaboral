/**
 * Cálculo de finiquito según Código del Trabajo.
 *
 * Componentes:
 * 1. Indemnización por años de servicio (Art. 163): solo Art. 161
 * 2. Indemnización sustitutiva aviso previo: si no dio 30 días
 * 3. Vacaciones proporcionales
 * 4. Remuneraciones pendientes (días trabajados del mes)
 * 5. Gratificación proporcional
 */

import { calcularVacacionesProporcionales } from "./vacation";

// ============================================
// TYPES
// ============================================

export type CausalTermino =
  | "MUTUO_ACUERDO"
  | "RENUNCIA"
  | "MUERTE"
  | "VENCIMIENTO_PLAZO"
  | "CONCLUSION_OBRA"
  | "CASO_FORTUITO"
  | "CONDUCTA_INDEBIDA"
  | "INASISTENCIA"
  | "ABANDONO"
  | "INCUMPLIMIENTO_GRAVE"
  | "NECESIDADES_EMPRESA"
  | "DESAHUCIO";

export interface InputFiniquito {
  trabajadorId: string;
  causal: CausalTermino;
  fechaTermino: Date;
  fechaAviso?: Date;
  fechaIngreso: Date;
  ultimaRemuneracion: number;
  gratificacion: boolean;
  sistemaGratificacion: "ART50" | "ART47";
  sueldoMinimo?: number;
  region?: string;
  vacacionesTomadas: {
    fechaDesde: Date;
    fechaHasta: Date;
    diasHabiles: number;
    estado: string;
  }[];
}

export interface ResultadoFiniquito {
  fechaIngreso: Date;
  fechaTermino: Date;
  antiguedadAnos: number;
  antiguedadMeses: number;
  causal: CausalTermino;
  descripcionCausal: string;
  indemnizacionAnos: number;
  anosIndemnizados: number;
  indemnizacionAviso: number;
  vacacionesProporcionales: number;
  diasVacacionesPendientes: number;
  remuneracionesPendientes: number;
  diasPendientes: number;
  gratificacionProporcional: number;
  otrosMontos: number;
  total: number;
  fechaLimiteFiniquito: Date;
  diasRestantes: number;
  requiereAvisoAFC: boolean;
  requiereCartaDespido: boolean;
  detalleCalculo: Record<string, unknown>;
}

// ============================================
// CAUSALES
// ============================================

export const DESCRIPCIONES_CAUSALES: Record<
  CausalTermino,
  {
    articulo: string;
    descripcion: string;
    tieneIndemnizacionAnos: boolean;
    requiereAviso30Dias: boolean;
    requiereCartaDespido: boolean;
  }
> = {
  MUTUO_ACUERDO: {
    articulo: "Art. 159 N°1",
    descripcion: "Las partes acuerdan terminar el contrato",
    tieneIndemnizacionAnos: false,
    requiereAviso30Dias: false,
    requiereCartaDespido: false,
  },
  RENUNCIA: {
    articulo: "Art. 159 N°2",
    descripcion: "El trabajador renuncia voluntariamente",
    tieneIndemnizacionAnos: false,
    requiereAviso30Dias: true,
    requiereCartaDespido: false,
  },
  MUERTE: {
    articulo: "Art. 159 N°3",
    descripcion: "Fallecimiento del trabajador",
    tieneIndemnizacionAnos: false,
    requiereAviso30Dias: false,
    requiereCartaDespido: false,
  },
  VENCIMIENTO_PLAZO: {
    articulo: "Art. 159 N°4",
    descripcion: "Se cumplió el plazo del contrato a plazo fijo",
    tieneIndemnizacionAnos: false,
    requiereAviso30Dias: false,
    requiereCartaDespido: false,
  },
  CONCLUSION_OBRA: {
    articulo: "Art. 159 N°5",
    descripcion: "Se terminó la obra o faena contratada",
    tieneIndemnizacionAnos: false,
    requiereAviso30Dias: false,
    requiereCartaDespido: false,
  },
  CASO_FORTUITO: {
    articulo: "Art. 159 N°6",
    descripcion: "Caso fortuito o fuerza mayor",
    tieneIndemnizacionAnos: false,
    requiereAviso30Dias: false,
    requiereCartaDespido: false,
  },
  CONDUCTA_INDEBIDA: {
    articulo: "Art. 160 N°1",
    descripcion: "Falta de probidad, conducta inmoral o acoso",
    tieneIndemnizacionAnos: false,
    requiereAviso30Dias: false,
    requiereCartaDespido: true,
  },
  INASISTENCIA: {
    articulo: "Art. 160 N°3",
    descripcion: "Inasistencias injustificadas",
    tieneIndemnizacionAnos: false,
    requiereAviso30Dias: false,
    requiereCartaDespido: true,
  },
  ABANDONO: {
    articulo: "Art. 160 N°4",
    descripcion: "Abandono del trabajo",
    tieneIndemnizacionAnos: false,
    requiereAviso30Dias: false,
    requiereCartaDespido: true,
  },
  INCUMPLIMIENTO_GRAVE: {
    articulo: "Art. 160 N°7",
    descripcion: "Incumplimiento grave de obligaciones del contrato",
    tieneIndemnizacionAnos: false,
    requiereAviso30Dias: false,
    requiereCartaDespido: true,
  },
  NECESIDADES_EMPRESA: {
    articulo: "Art. 161",
    descripcion: "Necesidades de la empresa",
    tieneIndemnizacionAnos: true,
    requiereAviso30Dias: true,
    requiereCartaDespido: true,
  },
  DESAHUCIO: {
    articulo: "Art. 161 inc.2",
    descripcion: "Desahucio del empleador (cargos de confianza)",
    tieneIndemnizacionAnos: true,
    requiereAviso30Dias: true,
    requiereCartaDespido: true,
  },
};

// ============================================
// CÁLCULO
// ============================================

export function calcularFiniquito(input: InputFiniquito): ResultadoFiniquito {
  const causalInfo = DESCRIPCIONES_CAUSALES[input.causal];
  const ingreso = new Date(input.fechaIngreso);
  const termino = new Date(input.fechaTermino);
  ingreso.setHours(0, 0, 0, 0);
  termino.setHours(0, 0, 0, 0);

  // Antigüedad
  let antiguedadAnos = termino.getFullYear() - ingreso.getFullYear();
  const m = termino.getMonth() - ingreso.getMonth();
  if (m < 0 || (m === 0 && termino.getDate() < ingreso.getDate())) {
    antiguedadAnos--;
  }
  antiguedadAnos = Math.max(0, antiguedadAnos);

  let antiguedadMeses =
    (termino.getFullYear() - ingreso.getFullYear()) * 12 +
    (termino.getMonth() - ingreso.getMonth());
  if (termino.getDate() < ingreso.getDate()) antiguedadMeses--;
  antiguedadMeses = Math.max(0, antiguedadMeses);

  // 1. Indemnización por años de servicio
  let indemnizacionAnos = 0;
  let anosIndemnizados = 0;
  if (causalInfo.tieneIndemnizacionAnos && antiguedadAnos >= 1) {
    anosIndemnizados = Math.min(antiguedadAnos, 11);
    indemnizacionAnos = anosIndemnizados * input.ultimaRemuneracion;
  }

  // 2. Indemnización sustitutiva aviso previo
  let indemnizacionAviso = 0;
  if (causalInfo.requiereAviso30Dias && causalInfo.tieneIndemnizacionAnos) {
    if (!input.fechaAviso) {
      indemnizacionAviso = input.ultimaRemuneracion;
    } else {
      const aviso = new Date(input.fechaAviso);
      const diffDias = Math.floor(
        (termino.getTime() - aviso.getTime()) / (1000 * 60 * 60 * 24)
      );
      if (diffDias < 30) {
        indemnizacionAviso = input.ultimaRemuneracion;
      }
    }
  }

  // 3. Vacaciones proporcionales
  const sueldoDiario = input.ultimaRemuneracion / 30;
  const vacInfo = calcularVacacionesProporcionales(
    ingreso,
    termino,
    input.vacacionesTomadas,
    sueldoDiario,
    input.region
  );

  // 4. Remuneraciones pendientes
  const diaDelMes = termino.getDate();
  const diasPendientes = diaDelMes;
  const remuneracionesPendientes = Math.round(sueldoDiario * diasPendientes);

  // 5. Gratificación proporcional
  let gratificacionProporcional = 0;
  if (input.gratificacion) {
    const sueldoMinimo = input.sueldoMinimo ?? 539000;
    if (input.sistemaGratificacion === "ART50") {
      const gratMensual = Math.min(
        input.ultimaRemuneracion * 0.25,
        (4.75 * sueldoMinimo) / 12
      );
      gratificacionProporcional = Math.round((gratMensual * diaDelMes) / 30);
    } else {
      gratificacionProporcional = Math.round(
        (input.ultimaRemuneracion * 0.3 * diaDelMes) / 30
      );
    }
  }

  // Total
  const total = Math.round(
    indemnizacionAnos +
      indemnizacionAviso +
      vacInfo.montoPagar +
      remuneracionesPendientes +
      gratificacionProporcional
  );

  // Fecha límite (10 días hábiles)
  const fechaLimiteFiniquito = new Date(termino);
  let diasHabilesContados = 0;
  while (diasHabilesContados < 10) {
    fechaLimiteFiniquito.setDate(fechaLimiteFiniquito.getDate() + 1);
    const dia = fechaLimiteFiniquito.getDay();
    if (dia !== 0 && dia !== 6) diasHabilesContados++;
  }

  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const diasRestantes = Math.ceil(
    (fechaLimiteFiniquito.getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24)
  );

  return {
    fechaIngreso: ingreso,
    fechaTermino: termino,
    antiguedadAnos,
    antiguedadMeses,
    causal: input.causal,
    descripcionCausal: `${causalInfo.articulo} — ${causalInfo.descripcion}`,
    indemnizacionAnos: Math.round(indemnizacionAnos),
    anosIndemnizados,
    indemnizacionAviso: Math.round(indemnizacionAviso),
    vacacionesProporcionales: vacInfo.montoPagar,
    diasVacacionesPendientes: Math.round(vacInfo.totalDias * 100) / 100,
    remuneracionesPendientes,
    diasPendientes,
    gratificacionProporcional,
    otrosMontos: 0,
    total,
    fechaLimiteFiniquito,
    diasRestantes,
    requiereAvisoAFC: true,
    requiereCartaDespido: causalInfo.requiereCartaDespido,
    detalleCalculo: {
      ultimaRemuneracion: input.ultimaRemuneracion,
      sueldoDiario,
      anosServicio: antiguedadAnos,
      anosIndemnizados,
      topeAnos: 11,
      diasVacProporcionales: vacInfo.diasProporcionales,
      diasVacPendientesAnteriores: vacInfo.diasPendientesAnteriores,
      totalDiasVacaciones: vacInfo.totalDias,
    },
  };
}
