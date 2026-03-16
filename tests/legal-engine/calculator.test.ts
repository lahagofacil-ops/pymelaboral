/**
 * Tests para la calculadora de liquidaciones
 * Usa la versión offline (no requiere DB)
 */

import { describe, test, expect } from "vitest";
import { calcularLiquidacionOffline } from "../../src/lib/legal-engine/calculator-offline";

describe("Calculadora de Liquidaciones", () => {
  test("Golden Case 1: Sueldo mínimo, indefinido, FONASA, AFP Modelo", () => {
    const resultado = calcularLiquidacionOffline({
      sueldoBase: 539000,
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

    expect(resultado.sueldoBase).toBe(539000);
    // Art. 50: min(25% * 539000 = 134750, 4.75 * 539000 / 12 = 213354) = 134750
    expect(resultado.gratificacion).toBe(134750);
    expect(resultado.horasExtra).toBe(0);
    expect(resultado.totalHaberes).toBe(539000 + 134750);

    const totalHaberes = resultado.totalHaberes;
    expect(resultado.afp).toBe(Math.round(totalHaberes * 0.10));
    expect(resultado.comisionAfp).toBe(Math.round(totalHaberes * 0.0058));
    expect(resultado.salud).toBe(Math.round(totalHaberes * 0.07));
    expect(resultado.cesantiaTrab).toBeGreaterThan(0);
    expect(resultado.impuestoRenta).toBe(0);

    expect(resultado.liquido).toBeGreaterThan(0);
    expect(resultado.liquido).toBeLessThan(resultado.totalHaberes);

    expect(resultado.sis).toBeGreaterThan(0);
    expect(resultado.cesantiaEmp).toBeGreaterThan(0);
    expect(resultado.mutual).toBeGreaterThan(0);
    expect(resultado.totalCostoEmp).toBe(
      resultado.sis + resultado.cesantiaEmp + resultado.mutual + resultado.aporteReforma
    );
    expect(resultado.totalDescuentos).toBe(
      resultado.afp + resultado.comisionAfp + resultado.salud + resultado.cesantiaTrab + resultado.impuestoRenta
    );
    expect(resultado.liquido).toBe(resultado.totalHaberes - resultado.totalDescuentos);
  });

  test("Golden Case 2: $1.200.000, plazo fijo, Isapre 8%, AFP Habitat", () => {
    const resultado = calcularLiquidacionOffline({
      sueldoBase: 1200000,
      gratificacion: true,
      sistemaGratificacion: "ART50",
      horasExtra: 0,
      horasSemanales: 42,
      bonos: 0,
      otrosHaberes: 0,
      afp: "Habitat",
      salud: "Isapre",
      tasaSalud: 0.08,
      tipoContrato: "PLAZO_FIJO",
      tasaMutual: 0.0095,
      tasaComisionAfp: 0.0127,
    });

    expect(resultado.sueldoBase).toBe(1200000);
    // Art. 50: min(300000, 213354) = 213354
    expect(resultado.gratificacion).toBe(213354);
    expect(resultado.totalHaberes).toBe(1200000 + 213354);

    const totalHaberes = resultado.totalHaberes;
    expect(resultado.afp).toBe(Math.round(totalHaberes * 0.10));
    expect(resultado.comisionAfp).toBe(Math.round(totalHaberes * 0.0127));
    expect(resultado.salud).toBe(Math.round(totalHaberes * 0.08));
    expect(resultado.cesantiaTrab).toBe(0); // Plazo fijo no paga
    expect(resultado.impuestoRenta).toBeGreaterThan(0);

    expect(resultado.liquido).toBeGreaterThan(0);
    expect(resultado.detalle.tasaCesantiaEmp).toBe(0.03);
    expect(resultado.totalCostoEmp).toBe(
      resultado.sis + resultado.cesantiaEmp + resultado.mutual + resultado.aporteReforma
    );
  });

  test("Part-time: paga cesantía como indefinido", () => {
    const resultado = calcularLiquidacionOffline({
      sueldoBase: 300000,
      gratificacion: true,
      sistemaGratificacion: "ART50",
      horasExtra: 0,
      horasSemanales: 20,
      bonos: 0,
      otrosHaberes: 0,
      afp: "UNO",
      salud: "FONASA",
      tasaSalud: 0.07,
      tipoContrato: "PART_TIME",
      tasaMutual: 0.0095,
      tasaComisionAfp: 0.0046,
    });

    expect(resultado.sueldoBase).toBe(300000);
    expect(resultado.gratificacion).toBeGreaterThan(0);
    expect(resultado.liquido).toBeGreaterThan(0);
    expect(resultado.cesantiaTrab).toBeGreaterThan(0);
    expect(resultado.detalle.tasaCesantiaEmp).toBe(0.024);
  });

  test("Horas extra: cálculo con recargo 50%", () => {
    const resultado = calcularLiquidacionOffline({
      sueldoBase: 800000,
      gratificacion: true,
      sistemaGratificacion: "ART50",
      horasExtra: 10,
      horasSemanales: 42,
      bonos: 0,
      otrosHaberes: 0,
      afp: "Cuprum",
      salud: "FONASA",
      tasaSalud: 0.07,
      tipoContrato: "INDEFINIDO",
      tasaMutual: 0.0095,
      tasaComisionAfp: 0.0069,
    });

    expect(resultado.horasExtra).toBeGreaterThan(0);
    expect(resultado.horasExtra).toBeGreaterThan(60000);
    expect(resultado.horasExtra).toBeLessThan(80000);
  });
});

describe("Liquidación completa — Verificación detallada", () => {
  test("CASO 1: Sueldo mínimo — desglose exacto", () => {
    const resultado = calcularLiquidacionOffline({
      sueldoBase: 539000,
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

    // Gratificación Art.50: min(539000 * 0.25, 4.75 * 539000 / 12)
    // = min(134750, 213354) = 134750
    expect(resultado.gratificacion).toBe(134750);
    expect(resultado.totalHaberes).toBe(673750); // 539000 + 134750

    // Descuentos sobre total haberes 673750
    expect(resultado.afp).toBe(67375);           // 673750 * 0.10
    expect(resultado.comisionAfp).toBe(3908);    // 673750 * 0.0058 (redondeado)
    expect(resultado.salud).toBe(47163);         // 673750 * 0.07 (redondeado)
    expect(resultado.cesantiaTrab).toBe(4043);   // 673750 * 0.006 (redondeado)

    // Costo empleador
    expect(resultado.sis).toBe(10376);           // 673750 * 0.0154
    expect(resultado.cesantiaEmp).toBe(16170);   // 673750 * 0.024
    expect(resultado.mutual).toBe(6401);         // 673750 * 0.0095
    expect(resultado.aporteReforma).toBe(6738);  // 673750 * 0.01
  });

  test("CASO 2: $1.500.000, plazo fijo, Isapre 8%, AFP Habitat", () => {
    const resultado = calcularLiquidacionOffline({
      sueldoBase: 1500000,
      gratificacion: true,
      sistemaGratificacion: "ART50",
      horasExtra: 0,
      horasSemanales: 42,
      bonos: 0,
      otrosHaberes: 0,
      afp: "Habitat",
      salud: "Isapre",
      tasaSalud: 0.08,
      tipoContrato: "PLAZO_FIJO",
      tasaMutual: 0.0095,
      tasaComisionAfp: 0.0127,
    });

    // Gratificación Art.50: min(1500000 * 0.25 = 375000, 4.75 * 539000 / 12 = 213354)
    // = 213354 (tope)
    expect(resultado.gratificacion).toBe(213354);

    // Renta imponible: 1500000 + 213354 = 1713354
    // Tope AFP = 90 * 38700 = 3483000 → no aplica tope
    expect(resultado.totalHaberes).toBe(1713354);

    // Cesantía plazo fijo: trabajador NO paga, empleador paga 3%
    expect(resultado.cesantiaTrab).toBe(0);
    expect(resultado.costoEmpleador || resultado.cesantiaEmp).toBeGreaterThan(0);
    expect(resultado.detalle.tasaCesantiaEmp).toBe(0.03);
  });

  test("CASO 3: Con 10 horas extra", () => {
    const resultado = calcularLiquidacionOffline({
      sueldoBase: 700000,
      gratificacion: true,
      sistemaGratificacion: "ART50",
      horasExtra: 10,
      horasSemanales: 42,
      bonos: 0,
      otrosHaberes: 0,
      afp: "Cuprum",
      salud: "FONASA",
      tasaSalud: 0.07,
      tipoContrato: "INDEFINIDO",
      tasaMutual: 0.0095,
      tasaComisionAfp: 0.0069,
    });

    // Hora extra = (sueldoBase / (horasSemanales * 4.33)) * 1.5
    // = (700000 / (42 * 4.33)) * 1.5
    // = (700000 / 181.86) * 1.5
    // = 3849.38 * 1.5 = 5774.07 por hora
    // 10 horas ≈ 57741 (redondeado)
    expect(resultado.horasExtra).toBeGreaterThan(40000);
    expect(resultado.horasExtra).toBeLessThan(70000);
  });

  test("CASO 4: Con bonos y otros haberes", () => {
    const resultado = calcularLiquidacionOffline({
      sueldoBase: 600000,
      gratificacion: true,
      sistemaGratificacion: "ART50",
      horasExtra: 0,
      horasSemanales: 42,
      bonos: 50000,
      otrosHaberes: 30000,
      afp: "ProVida",
      salud: "FONASA",
      tasaSalud: 0.07,
      tipoContrato: "INDEFINIDO",
      tasaMutual: 0.0095,
      tasaComisionAfp: 0.0141,
    });

    const gratEsperada = Math.round(Math.min(600000 * 0.25, (4.75 * 539000) / 12));
    expect(resultado.gratificacion).toBe(gratEsperada);
    expect(resultado.totalHaberes).toBe(
      600000 + gratEsperada + 50000 + 30000
    );
    expect(resultado.bonos).toBe(50000);
    expect(resultado.otrosHaberes).toBe(30000);
  });

  test("CASO 5: Gratificación Art.47 (30%)", () => {
    const resultado = calcularLiquidacionOffline({
      sueldoBase: 800000,
      gratificacion: true,
      sistemaGratificacion: "ART47",
      horasExtra: 0,
      horasSemanales: 42,
      bonos: 0,
      otrosHaberes: 0,
      afp: "Capital",
      salud: "FONASA",
      tasaSalud: 0.07,
      tipoContrato: "INDEFINIDO",
      tasaMutual: 0.0095,
      tasaComisionAfp: 0.0144,
    });

    // Art.47: 30% del sueldo
    expect(resultado.gratificacion).toBe(Math.round(800000 * 0.3));
    expect(resultado.totalHaberes).toBe(800000 + 240000);
  });

  test("CASO 6: Sin gratificación", () => {
    const resultado = calcularLiquidacionOffline({
      sueldoBase: 700000,
      gratificacion: false,
      sistemaGratificacion: "ART50",
      horasExtra: 0,
      horasSemanales: 42,
      bonos: 0,
      otrosHaberes: 0,
      afp: "Habitat",
      salud: "FONASA",
      tasaSalud: 0.07,
      tipoContrato: "INDEFINIDO",
      tasaMutual: 0.0095,
      tasaComisionAfp: 0.0127,
    });

    expect(resultado.gratificacion).toBe(0);
    expect(resultado.totalHaberes).toBe(700000);
  });

  test("CASO 7: Impuesto renta debe ser $0 para sueldo bajo", () => {
    const resultado = calcularLiquidacionOffline({
      sueldoBase: 539000,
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

    // Base tributable para sueldo mínimo está bajo el tramo exento (13.5 UTM)
    expect(resultado.impuestoRenta).toBe(0);
  });

  test("CASO 8: Impuesto renta > 0 para sueldo alto", () => {
    const resultado = calcularLiquidacionOffline({
      sueldoBase: 3000000,
      gratificacion: true,
      sistemaGratificacion: "ART50",
      horasExtra: 0,
      horasSemanales: 42,
      bonos: 0,
      otrosHaberes: 0,
      afp: "Habitat",
      salud: "Isapre",
      tasaSalud: 0.08,
      tipoContrato: "INDEFINIDO",
      tasaMutual: 0.0095,
      tasaComisionAfp: 0.0127,
    });

    expect(resultado.impuestoRenta).toBeGreaterThan(0);
    // Verificar que el líquido + descuentos = total haberes
    expect(resultado.liquido + resultado.totalDescuentos).toBe(resultado.totalHaberes);
  });
});

describe("Cotizaciones previsionales — verificación offline", () => {
  test("Montos cotización correctos para contrato indefinido", () => {
    const resultado = calcularLiquidacionOffline({
      sueldoBase: 800000,
      gratificacion: true,
      sistemaGratificacion: "ART50",
      horasExtra: 0,
      horasSemanales: 42,
      bonos: 0,
      otrosHaberes: 0,
      afp: "Capital",
      salud: "FONASA",
      tasaSalud: 0.07,
      tipoContrato: "INDEFINIDO",
      tasaMutual: 0.0095,
      tasaComisionAfp: 0.0144,
    });

    // AFP trabajador = 10% de renta imponible
    expect(resultado.afp).toBe(Math.round(resultado.detalle.rentaImponibleAfp * 0.10));
    // Salud = 7% de renta imponible
    expect(resultado.salud).toBe(Math.round(resultado.detalle.rentaImponibleAfp * 0.07));
    // Cesantía trabajador = 0.6% indefinido
    expect(resultado.cesantiaTrab).toBe(
      Math.round(resultado.detalle.rentaImponibleCesantia * 0.006)
    );
    // Cesantía empleador = 2.4% indefinido
    expect(resultado.cesantiaEmp).toBe(
      Math.round(resultado.detalle.rentaImponibleCesantia * 0.024)
    );
  });

  test("Plazo fijo: trabajador no paga cesantía, empleador 3%", () => {
    const resultado = calcularLiquidacionOffline({
      sueldoBase: 600000,
      gratificacion: true,
      sistemaGratificacion: "ART50",
      horasExtra: 0,
      horasSemanales: 42,
      bonos: 0,
      otrosHaberes: 0,
      afp: "Modelo",
      salud: "FONASA",
      tasaSalud: 0.07,
      tipoContrato: "PLAZO_FIJO",
      tasaMutual: 0.0095,
      tasaComisionAfp: 0.0058,
    });

    expect(resultado.cesantiaTrab).toBe(0);
    expect(resultado.cesantiaEmp).toBe(
      Math.round(resultado.detalle.rentaImponibleCesantia * 0.03)
    );
    expect(resultado.detalle.tasaCesantiaTrab).toBe(0);
    expect(resultado.detalle.tasaCesantiaEmp).toBe(0.03);
  });
});
