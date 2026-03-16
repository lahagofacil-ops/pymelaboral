import { describe, it, expect } from "vitest";
import {
  calcularVacaciones,
  calcularVacacionesProporcionales,
} from "@/lib/legal-engine/vacation";
import { calcularDiasHabiles } from "@/lib/legal-engine/attendance";

describe("calcularVacaciones", () => {
  it("debe dar 15 días base para 1 año de antigüedad", () => {
    const fechaIngreso = new Date();
    fechaIngreso.setFullYear(fechaIngreso.getFullYear() - 1);
    fechaIngreso.setMonth(fechaIngreso.getMonth() - 1); // ensure > 1 year

    const resultado = calcularVacaciones(fechaIngreso, []);

    expect(resultado.diasBase).toBe(15);
    expect(resultado.diasProgresivos).toBe(0);
    expect(resultado.diasTotalesAnuales).toBe(15);
    expect(resultado.esProporcional).toBe(false);
    expect(resultado.diasPendientes).toBe(15);
  });

  it("debe dar proporcional para 8 meses de antigüedad", () => {
    const fechaIngreso = new Date();
    fechaIngreso.setMonth(fechaIngreso.getMonth() - 8);

    const resultado = calcularVacaciones(fechaIngreso, []);

    expect(resultado.esProporcional).toBe(true);
    expect(resultado.antiguedadAnos).toBe(0);
    expect(resultado.antiguedadMeses).toBe(8);
    // (8/12) * 15 = 10
    expect(resultado.diasProporcionales).toBe(10);
  });

  it("debe dar días progresivos con 12+ años de antigüedad", () => {
    const fechaIngreso = new Date();
    fechaIngreso.setFullYear(fechaIngreso.getFullYear() - 14);

    const resultado = calcularVacaciones(fechaIngreso, []);

    expect(resultado.diasBase).toBe(15);
    // 14 años → (14 - 10) / 3 = floor(1.33) = 1 día progresivo
    expect(resultado.diasProgresivos).toBe(1);
    expect(resultado.diasTotalesAnuales).toBe(16);
  });

  it("debe dar 20 días base para región Magallanes", () => {
    const fechaIngreso = new Date();
    fechaIngreso.setFullYear(fechaIngreso.getFullYear() - 2);

    const resultado = calcularVacaciones(fechaIngreso, [], "Magallanes");

    expect(resultado.diasBase).toBe(20);
    expect(resultado.diasTotalesAnuales).toBe(20);
  });
});

describe("calcularVacacionesProporcionales", () => {
  it("debe calcular proporcional correctamente al término", () => {
    const fechaIngreso = new Date("2024-06-01");
    const fechaTermino = new Date("2026-03-01");
    const sueldoDiario = 20000;

    const resultado = calcularVacacionesProporcionales(
      fechaIngreso,
      fechaTermino,
      [],
      sueldoDiario
    );

    // 1 año completo → 15 días pendientes anteriores
    // Período actual: jun 2025 → mar 2026 = 9 meses → (9/12)*15 = 11.25
    expect(resultado.diasPendientesAnteriores).toBe(15);
    expect(resultado.diasProporcionales).toBeGreaterThan(0);
    expect(resultado.montoPagar).toBeGreaterThan(0);
  });
});

describe("calcularDiasHabiles", () => {
  it("debe excluir fines de semana y feriados", () => {
    // Use explicit local dates to avoid timezone issues
    const desde = new Date(2025, 2, 3); // Lunes 3 mar 2025
    const hasta = new Date(2025, 2, 7); // Viernes 7 mar 2025
    const feriados: Date[] = [];

    const dias = calcularDiasHabiles(desde, hasta, feriados);
    expect(dias).toBe(5);
  });

  it("debe descontar feriados", () => {
    const desde = new Date(2025, 2, 3); // Lunes 3 mar 2025
    const hasta = new Date(2025, 2, 7); // Viernes 7 mar 2025
    const feriados = [new Date(2025, 2, 5)]; // miércoles feriado

    const dias = calcularDiasHabiles(desde, hasta, feriados);
    expect(dias).toBe(4);
  });
});
