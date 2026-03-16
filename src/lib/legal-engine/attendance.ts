/**
 * Cálculo de horas trabajadas y jornada laboral.
 *
 * Reglas del Código del Trabajo:
 * - Jornada máxima legal: 44 hrs/semana (42 desde 26 abril 2026)
 * - Horas extra máximo: 2 por día
 * - Colación (mínimo 30 min) NO cuenta como jornada
 * - Recargo hora extra: 50% sobre sueldo convenido
 */

export interface CalculoHoras {
  horasOrdinarias: number;
  horasExtra: number;
  minutosColacion: number;
  alerta?: string;
}

export interface ResumenSemanal {
  horasOrdinarias: number;
  horasExtra: number;
  alertaJornada?: string;
}

export interface RegistroAsistencia {
  fecha: Date;
  entrada: Date | null;
  salida: Date | null;
  horasOrdinarias: number | null;
  horasExtra: number;
  tipoDia: string;
}

export interface ResumenMensual {
  diasTrabajados: number;
  diasAusentes: number;
  horasOrdinarias: number;
  horasExtra: number;
  atrasos: number;
  minutosAtraso: number;
  alertas: string[];
}

// Jornada máxima legal según fecha
export function getJornadaMaximaLegal(fecha: Date = new Date()): number {
  const reduccion42 = new Date("2026-04-26");
  return fecha >= reduccion42 ? 42 : 44;
}

/**
 * Calcula las horas trabajadas en un día y determina horas extra.
 */
export function calcularHorasDia(
  entrada: Date,
  salida: Date,
  horasDiariasContrato: number,
  minutosColacion: number = 30
): CalculoHoras {
  // 1. Calcular diferencia total en minutos
  const diffMs = salida.getTime() - entrada.getTime();
  const totalMinutos = diffMs / (1000 * 60);

  // 2. Restar colación
  const minutosTrabajados = Math.max(0, totalMinutos - minutosColacion);
  const horasTrabajadas = minutosTrabajados / 60;

  // 3. Determinar horas ordinarias y extra
  let horasOrdinarias: number;
  let horasExtra: number;
  let alerta: string | undefined;

  if (horasTrabajadas <= horasDiariasContrato) {
    horasOrdinarias = Math.round(horasTrabajadas * 100) / 100;
    horasExtra = 0;
  } else {
    horasOrdinarias = horasDiariasContrato;
    const extraBruto = horasTrabajadas - horasDiariasContrato;

    // 4. Máximo 2 horas extra por día
    if (extraBruto > 2) {
      horasExtra = 2;
      alerta = `Se registraron ${extraBruto.toFixed(1)} hrs extra, pero el máximo legal es 2 hrs/día. Se registran solo 2 hrs extra.`;
    } else {
      horasExtra = Math.round(extraBruto * 100) / 100;
    }
  }

  return {
    horasOrdinarias,
    horasExtra,
    minutosColacion,
    alerta,
  };
}

/**
 * Calcula el resumen semanal de horas.
 */
export function calcularResumenSemanal(
  registros: RegistroAsistencia[],
  horasSemanalesContrato: number,
  fecha?: Date
): ResumenSemanal {
  let horasOrdinarias = 0;
  let horasExtra = 0;

  for (const r of registros) {
    horasOrdinarias += Number(r.horasOrdinarias ?? 0);
    horasExtra += Number(r.horasExtra ?? 0);
  }

  horasOrdinarias = Math.round(horasOrdinarias * 100) / 100;
  horasExtra = Math.round(horasExtra * 100) / 100;

  const maxLegal = getJornadaMaximaLegal(fecha);
  let alertaJornada: string | undefined;

  const totalHoras = horasOrdinarias + horasExtra;
  if (totalHoras > maxLegal) {
    alertaJornada = `Se acumularon ${totalHoras.toFixed(1)} hrs esta semana. Máximo legal: ${maxLegal} hrs.`;
  }

  return { horasOrdinarias, horasExtra, alertaJornada };
}

/**
 * Calcula el resumen mensual de asistencia.
 */
export function calcularResumenMensual(
  registros: RegistroAsistencia[],
  horasSemanalesContrato: number,
  distribucionDias: number,
  feriados: Date[],
  anio: number,
  mes: number // 1-based
): ResumenMensual {
  const alertas: string[] = [];

  // Calcular días hábiles del mes
  const diasDelMes = new Date(anio, mes, 0).getDate();
  const feriadoSet = new Set(
    feriados.map((f) => f.toISOString().split("T")[0])
  );

  let diasHabiles = 0;
  for (let d = 1; d <= diasDelMes; d++) {
    const fecha = new Date(anio, mes - 1, d);
    const diaSemana = fecha.getDay();
    const fechaStr = fecha.toISOString().split("T")[0];

    // Excluir domingos
    if (diaSemana === 0) continue;
    // Excluir sábados si distribución es 5 días
    if (distribucionDias <= 5 && diaSemana === 6) continue;
    // Excluir feriados
    if (feriadoSet.has(fechaStr)) continue;

    diasHabiles++;
  }

  // Mapear registros por fecha
  const registroMap = new Map<string, RegistroAsistencia>();
  for (const r of registros) {
    const fechaStr = new Date(r.fecha).toISOString().split("T")[0];
    registroMap.set(fechaStr, r);
  }

  let diasTrabajados = 0;
  let diasAusentes = 0;
  let horasOrdinarias = 0;
  let horasExtra = 0;
  let atrasos = 0;
  let minutosAtraso = 0;

  // Hora teórica de entrada (8:30 por defecto)
  const horaEntradaEsperada = 8 * 60 + 30; // 8:30 en minutos

  for (let d = 1; d <= diasDelMes; d++) {
    const fecha = new Date(anio, mes - 1, d);
    const diaSemana = fecha.getDay();
    const fechaStr = fecha.toISOString().split("T")[0];

    // Solo considerar días hábiles
    if (diaSemana === 0) continue;
    if (distribucionDias <= 5 && diaSemana === 6) continue;
    if (feriadoSet.has(fechaStr)) continue;

    // Si la fecha es futura, no contar
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    if (fecha > hoy) continue;

    const registro = registroMap.get(fechaStr);

    if (!registro || (!registro.entrada && registro.tipoDia === "LABORAL")) {
      // Check if is vacation or permiso
      if (
        registro &&
        (registro.tipoDia === "VACACION" || registro.tipoDia === "PERMISO")
      ) {
        // No contar como ausente
        continue;
      }
      diasAusentes++;
      continue;
    }

    if (
      registro.tipoDia === "VACACION" ||
      registro.tipoDia === "PERMISO" ||
      registro.tipoDia === "LICENCIA"
    ) {
      continue;
    }

    if (registro.entrada) {
      diasTrabajados++;
      horasOrdinarias += Number(registro.horasOrdinarias ?? 0);
      horasExtra += Number(registro.horasExtra ?? 0);

      // Detectar atraso
      const entradaMin =
        new Date(registro.entrada).getHours() * 60 +
        new Date(registro.entrada).getMinutes();
      if (entradaMin > horaEntradaEsperada + 5) {
        // 5 min tolerancia
        atrasos++;
        minutosAtraso += entradaMin - horaEntradaEsperada;
      }
    }
  }

  // Alertas
  const maxLegal = getJornadaMaximaLegal(new Date(anio, mes - 1, 1));
  const horasDiarias = horasSemanalesContrato / distribucionDias;

  if (diasAusentes > 2) {
    alertas.push(
      `${diasAusentes} inasistencias en el mes. Si son injustificadas, pueden configurar causal de despido.`
    );
  }

  if (atrasos > 5) {
    alertas.push(
      `${atrasos} atrasos en el mes (${minutosAtraso} minutos totales).`
    );
  }

  return {
    diasTrabajados,
    diasAusentes,
    horasOrdinarias: Math.round(horasOrdinarias * 100) / 100,
    horasExtra: Math.round(horasExtra * 100) / 100,
    atrasos,
    minutosAtraso,
    alertas,
  };
}

/**
 * Calcula los días hábiles entre dos fechas (excluye sábados, domingos y feriados).
 */
export function calcularDiasHabiles(
  desde: Date,
  hasta: Date,
  feriados: Date[]
): number {
  const feriadoSet = new Set(
    feriados.map((f) => {
      const d = new Date(f);
      d.setHours(0, 0, 0, 0);
      return d.getTime();
    })
  );

  let count = 0;
  const current = new Date(desde);
  current.setHours(0, 0, 0, 0);
  const end = new Date(hasta);
  end.setHours(0, 0, 0, 0);

  while (current <= end) {
    const diaSemana = current.getDay();
    if (diaSemana !== 0 && diaSemana !== 6 && !feriadoSet.has(current.getTime())) {
      count++;
    }
    current.setDate(current.getDate() + 1);
  }

  return count;
}
