// AFP names mapping for commission lookup
export const AFP_KEYS: Record<string, string> = {
  UNO: "afp_uno",
  Modelo: "afp_modelo",
  Cuprum: "afp_cuprum",
  PlanVital: "afp_planvital",
  Capital: "afp_capital",
  Habitat: "afp_habitat",
  ProVida: "afp_provida",
};

// Legal rule keys
export const REGLA_KEYS = {
  SUELDO_MINIMO: "sueldo_minimo",
  SUELDO_MINIMO_MENORES: "sueldo_minimo_menores",
  TOPE_IMPONIBLE_AFP_UF: "tope_imponible_afp_uf",
  TOPE_IMPONIBLE_CESANTIA_UF: "tope_imponible_cesantia_uf",
  TASA_AFP_OBLIGATORIA: "tasa_afp_obligatoria",
  TASA_SALUD_FONASA: "tasa_salud_fonasa",
  TASA_SIS: "tasa_sis",
  TASA_CESANTIA_TRABAJADOR: "tasa_cesantia_trabajador",
  TASA_CESANTIA_EMPLEADOR_INDEFINIDO: "tasa_cesantia_empleador_indefinido",
  TASA_CESANTIA_EMPLEADOR_PLAZO_FIJO: "tasa_cesantia_empleador_plazo_fijo",
  TASA_MUTUAL_BASE: "tasa_mutual_base",
  TASA_APORTE_REFORMA: "tasa_aporte_reforma",
  HORAS_SEMANALES_MAX: "horas_semanales_max",
  RECARGO_HORA_EXTRA: "recargo_hora_extra",
  DIAS_VACACIONES_ANUALES: "dias_vacaciones_anuales",
  TOPE_INDEMNIZACION_ANOS: "tope_indemnizacion_anos",
} as const;
