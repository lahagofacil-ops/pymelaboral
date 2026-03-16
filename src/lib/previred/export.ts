/**
 * Genera un archivo CSV compatible con formato de carga Previred.
 * Formato simplificado para PYMEs con campos esenciales.
 */

// Códigos AFP para Previred
export const CODIGOS_AFP: Record<string, string> = {
  Capital: "33",
  Cuprum: "34",
  Habitat: "35",
  PlanVital: "36",
  ProVida: "37",
  Modelo: "38",
  UNO: "39",
};

// Códigos Salud
export const CODIGOS_SALUD: Record<string, string> = {
  FONASA: "1",
  Isapre: "2",
};

export interface CotizacionPrevired {
  trabajador: {
    rut: string;
    nombre: string;
    apellidoPaterno: string;
    apellidoMaterno: string | null;
    afp: string;
    salud: string;
    sexo?: string;
  };
  rentaImponible: number;
  afpTrabajador: number;
  comisionAfp: number;
  salud: number;
  cesantiaTrab: number;
  cesantiaEmp: number;
  sis: number;
  mutual: number;
  aporteReforma: number;
}

export interface ResumenPrevired {
  totalAfpTrabajador: number;
  totalComisionAfp: number;
  totalSalud: number;
  totalCesantiaTrab: number;
  totalCesantiaEmp: number;
  totalSis: number;
  totalMutual: number;
  totalAporteReforma: number;
  totalGeneral: number;
  trabajadores: number;
}

function separarRut(rut: string): { cuerpo: string; dv: string } {
  const clean = rut.replace(/[^0-9kK]/g, "");
  return {
    cuerpo: clean.slice(0, -1),
    dv: clean.slice(-1).toUpperCase(),
  };
}

export function generarArchivoPrevired(
  cotizaciones: CotizacionPrevired[],
  periodo: string
): string {
  const headers = [
    "RUT",
    "DV",
    "Apellido Paterno",
    "Apellido Materno",
    "Nombres",
    "Sexo",
    "Código AFP",
    "Renta Imponible AFP",
    "Cotización Obligatoria AFP",
    "Cotización SIS",
    "Ahorro Voluntario",
    "Código Salud",
    "Renta Imponible Salud",
    "Cotización Salud",
    "Renta Imponible Cesantía",
    "Aporte Trabajador Cesantía",
    "Aporte Empleador Cesantía",
    "Código Mutual",
    "Renta Imponible Mutual",
    "Cotización Mutual",
    "Aporte Empleador Reforma",
  ];

  const rows = cotizaciones.map((c) => {
    const { cuerpo, dv } = separarRut(c.trabajador.rut);
    const codigoAfp = CODIGOS_AFP[c.trabajador.afp] || "38";
    const codigoSalud = CODIGOS_SALUD[c.trabajador.salud] || "1";

    return [
      cuerpo,
      dv,
      c.trabajador.apellidoPaterno,
      c.trabajador.apellidoMaterno || "",
      c.trabajador.nombre,
      c.trabajador.sexo || "M",
      codigoAfp,
      Math.round(c.rentaImponible),
      Math.round(c.afpTrabajador),
      Math.round(c.sis),
      0, // Ahorro voluntario
      codigoSalud,
      Math.round(c.rentaImponible),
      Math.round(c.salud),
      Math.round(c.rentaImponible),
      Math.round(c.cesantiaTrab),
      Math.round(c.cesantiaEmp),
      "1", // Código mutual (default)
      Math.round(c.rentaImponible),
      Math.round(c.mutual),
      Math.round(c.aporteReforma),
    ].join(";");
  });

  return [headers.join(";"), ...rows].join("\n");
}

export function generarResumenPrevired(
  cotizaciones: CotizacionPrevired[]
): ResumenPrevired {
  const resumen: ResumenPrevired = {
    totalAfpTrabajador: 0,
    totalComisionAfp: 0,
    totalSalud: 0,
    totalCesantiaTrab: 0,
    totalCesantiaEmp: 0,
    totalSis: 0,
    totalMutual: 0,
    totalAporteReforma: 0,
    totalGeneral: 0,
    trabajadores: cotizaciones.length,
  };

  for (const c of cotizaciones) {
    resumen.totalAfpTrabajador += c.afpTrabajador;
    resumen.totalComisionAfp += c.comisionAfp;
    resumen.totalSalud += c.salud;
    resumen.totalCesantiaTrab += c.cesantiaTrab;
    resumen.totalCesantiaEmp += c.cesantiaEmp;
    resumen.totalSis += c.sis;
    resumen.totalMutual += c.mutual;
    resumen.totalAporteReforma += c.aporteReforma;
  }

  resumen.totalGeneral =
    resumen.totalAfpTrabajador +
    resumen.totalComisionAfp +
    resumen.totalSalud +
    resumen.totalCesantiaTrab +
    resumen.totalCesantiaEmp +
    resumen.totalSis +
    resumen.totalMutual +
    resumen.totalAporteReforma;

  // Round everything
  resumen.totalAfpTrabajador = Math.round(resumen.totalAfpTrabajador);
  resumen.totalComisionAfp = Math.round(resumen.totalComisionAfp);
  resumen.totalSalud = Math.round(resumen.totalSalud);
  resumen.totalCesantiaTrab = Math.round(resumen.totalCesantiaTrab);
  resumen.totalCesantiaEmp = Math.round(resumen.totalCesantiaEmp);
  resumen.totalSis = Math.round(resumen.totalSis);
  resumen.totalMutual = Math.round(resumen.totalMutual);
  resumen.totalAporteReforma = Math.round(resumen.totalAporteReforma);
  resumen.totalGeneral = Math.round(resumen.totalGeneral);

  return resumen;
}
