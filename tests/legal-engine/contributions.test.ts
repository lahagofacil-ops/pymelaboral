/**
 * Tests para cotizaciones previsionales y exportación Previred
 */

import { describe, test, expect } from "vitest";
import { calcularLiquidacionOffline } from "../../src/lib/legal-engine/calculator-offline";
import {
  generarArchivoPrevired,
  generarResumenPrevired,
  CODIGOS_AFP,
  type CotizacionPrevired,
} from "../../src/lib/previred/export";

describe("Cotizaciones previsionales", () => {
  test("Cotización correcta para contrato indefinido", () => {
    const resultado = calcularLiquidacionOffline({
      sueldoBase: 800000,
      gratificacion: true,
      sistemaGratificacion: "ART50",
      horasExtra: 0,
      horasSemanales: 42,
      bonos: 0,
      otrosHaberes: 0,
      afp: "Modelo",
      salud: "FONASA",
      tasaSalud: 0.07,
      tipoContrato: "INDEFINIDO",
      tasaMutual: 0.0095,
      tasaComisionAfp: 0.0058,
    });

    // Verify cotización amounts match liquidación
    expect(resultado.afp).toBe(Math.round(resultado.detalle.rentaImponibleAfp * 0.10));
    expect(resultado.salud).toBe(Math.round(resultado.detalle.rentaImponibleAfp * 0.07));
    expect(resultado.cesantiaTrab).toBeGreaterThan(0);
    expect(resultado.cesantiaEmp).toBeGreaterThan(0);
    expect(resultado.sis).toBeGreaterThan(0);
    expect(resultado.mutual).toBeGreaterThan(0);
  });

  test("Plazo fijo: trabajador no paga cesantía", () => {
    const resultado = calcularLiquidacionOffline({
      sueldoBase: 600000,
      gratificacion: true,
      sistemaGratificacion: "ART50",
      horasExtra: 0,
      horasSemanales: 42,
      bonos: 0,
      otrosHaberes: 0,
      afp: "Capital",
      salud: "FONASA",
      tasaSalud: 0.07,
      tipoContrato: "PLAZO_FIJO",
      tasaMutual: 0.0095,
      tasaComisionAfp: 0.0144,
    });

    expect(resultado.cesantiaTrab).toBe(0);
    expect(resultado.cesantiaEmp).toBeGreaterThan(0);
    // Empleador paga 3% para plazo fijo
    expect(resultado.detalle.tasaCesantiaEmp).toBe(0.03);
  });

  test("Exportación Previred genera CSV válido", () => {
    const cotizaciones: CotizacionPrevired[] = [
      {
        trabajador: {
          rut: "12345678-9",
          nombre: "Juan",
          apellidoPaterno: "Pérez",
          apellidoMaterno: "López",
          afp: "Modelo",
          salud: "FONASA",
        },
        rentaImponible: 800000,
        afpTrabajador: 80000,
        comisionAfp: 4640,
        salud: 56000,
        cesantiaTrab: 4800,
        cesantiaEmp: 19200,
        sis: 12320,
        mutual: 7600,
        aporteReforma: 8000,
      },
      {
        trabajador: {
          rut: "98765432-1",
          nombre: "María",
          apellidoPaterno: "González",
          apellidoMaterno: "Soto",
          afp: "Habitat",
          salud: "Isapre",
        },
        rentaImponible: 1200000,
        afpTrabajador: 120000,
        comisionAfp: 15240,
        salud: 96000,
        cesantiaTrab: 0,
        cesantiaEmp: 36000,
        sis: 18480,
        mutual: 11400,
        aporteReforma: 12000,
      },
    ];

    const csv = generarArchivoPrevired(cotizaciones, "2026-03");

    // Verify CSV structure
    const lines = csv.split("\n");
    expect(lines.length).toBe(3); // header + 2 rows

    // Verify header
    expect(lines[0]).toContain("RUT");
    expect(lines[0]).toContain("Código AFP");

    // Verify first worker data
    const fields1 = lines[1].split(";");
    expect(fields1[0]).toBe("12345678"); // RUT without DV
    expect(fields1[1]).toBe("9"); // DV
    expect(fields1[2]).toBe("Pérez"); // Apellido paterno
    expect(fields1[6]).toBe(CODIGOS_AFP["Modelo"]); // Código AFP

    // Verify second worker
    const fields2 = lines[2].split(";");
    expect(fields2[0]).toBe("98765432");
    expect(fields2[6]).toBe(CODIGOS_AFP["Habitat"]);
  });

  test("Resumen Previred calcula totales correctamente", () => {
    const cotizaciones: CotizacionPrevired[] = [
      {
        trabajador: {
          rut: "12345678-9",
          nombre: "Juan",
          apellidoPaterno: "Pérez",
          apellidoMaterno: null,
          afp: "Modelo",
          salud: "FONASA",
        },
        rentaImponible: 800000,
        afpTrabajador: 80000,
        comisionAfp: 4640,
        salud: 56000,
        cesantiaTrab: 4800,
        cesantiaEmp: 19200,
        sis: 12320,
        mutual: 7600,
        aporteReforma: 8000,
      },
      {
        trabajador: {
          rut: "98765432-1",
          nombre: "María",
          apellidoPaterno: "González",
          apellidoMaterno: null,
          afp: "Habitat",
          salud: "FONASA",
        },
        rentaImponible: 600000,
        afpTrabajador: 60000,
        comisionAfp: 3480,
        salud: 42000,
        cesantiaTrab: 3600,
        cesantiaEmp: 14400,
        sis: 9240,
        mutual: 5700,
        aporteReforma: 6000,
      },
    ];

    const resumen = generarResumenPrevired(cotizaciones);

    expect(resumen.trabajadores).toBe(2);
    expect(resumen.totalAfpTrabajador).toBe(140000);
    expect(resumen.totalSalud).toBe(98000);
    expect(resumen.totalCesantiaTrab).toBe(8400);
    expect(resumen.totalCesantiaEmp).toBe(33600);
    expect(resumen.totalGeneral).toBeGreaterThan(0);
    expect(resumen.totalGeneral).toBe(
      resumen.totalAfpTrabajador +
        resumen.totalComisionAfp +
        resumen.totalSalud +
        resumen.totalCesantiaTrab +
        resumen.totalCesantiaEmp +
        resumen.totalSis +
        resumen.totalMutual +
        resumen.totalAporteReforma
    );
  });
});
