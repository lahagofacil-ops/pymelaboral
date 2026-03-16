import { describe, it, expect } from "vitest";
import { calcularFiniquito, DESCRIPCIONES_CAUSALES } from "@/lib/legal-engine/termination";
import type { InputFiniquito } from "@/lib/legal-engine/termination";

function makeInput(overrides: Partial<InputFiniquito> = {}): InputFiniquito {
  return {
    trabajadorId: "test-id",
    causal: "NECESIDADES_EMPRESA",
    fechaTermino: new Date("2026-03-15"),
    fechaIngreso: new Date("2023-03-15"),
    ultimaRemuneracion: 800000,
    gratificacion: true,
    sistemaGratificacion: "ART50",
    vacacionesTomadas: [],
    ...overrides,
  };
}

describe("calcularFiniquito", () => {
  it("debe calcular correctamente con Necesidades de la Empresa (3 años)", () => {
    const input = makeInput({
      causal: "NECESIDADES_EMPRESA",
      fechaIngreso: new Date("2023-03-15"),
      fechaTermino: new Date("2026-03-15"),
      ultimaRemuneracion: 800000,
    });

    const resultado = calcularFiniquito(input);

    expect(resultado.causal).toBe("NECESIDADES_EMPRESA");
    expect(resultado.antiguedadAnos).toBe(3);
    expect(resultado.anosIndemnizados).toBe(3);
    // 3 × 800,000 = 2,400,000
    expect(resultado.indemnizacionAnos).toBe(2400000);
    // Sin aviso previo → 1 mes
    expect(resultado.indemnizacionAviso).toBe(800000);
    expect(resultado.total).toBeGreaterThan(0);
    expect(resultado.requiereCartaDespido).toBe(true);
    expect(resultado.requiereAvisoAFC).toBe(true);
  });

  it("debe NO dar indemnización por años en caso de renuncia", () => {
    const input = makeInput({
      causal: "RENUNCIA",
      fechaIngreso: new Date("2020-01-01"),
      fechaTermino: new Date("2026-03-15"),
    });

    const resultado = calcularFiniquito(input);

    expect(resultado.indemnizacionAnos).toBe(0);
    expect(resultado.indemnizacionAviso).toBe(0);
    expect(resultado.anosIndemnizados).toBe(0);
    // Solo vacaciones + remuneraciones pendientes + gratificación
    expect(resultado.vacacionesProporcionales).toBeGreaterThanOrEqual(0);
    expect(resultado.remuneracionesPendientes).toBeGreaterThan(0);
  });

  it("debe NO dar indemnización en vencimiento plazo fijo", () => {
    const input = makeInput({
      causal: "VENCIMIENTO_PLAZO",
      fechaIngreso: new Date("2025-03-15"),
      fechaTermino: new Date("2026-03-15"),
    });

    const resultado = calcularFiniquito(input);

    expect(resultado.indemnizacionAnos).toBe(0);
    expect(resultado.indemnizacionAviso).toBe(0);
    expect(resultado.requiereCartaDespido).toBe(false);
  });

  it("debe topar en 11 años de indemnización", () => {
    const input = makeInput({
      causal: "NECESIDADES_EMPRESA",
      fechaIngreso: new Date("2010-01-01"),
      fechaTermino: new Date("2026-03-15"),
      ultimaRemuneracion: 1000000,
    });

    const resultado = calcularFiniquito(input);

    // 16 años de antigüedad, pero tope 11
    expect(resultado.antiguedadAnos).toBe(16);
    expect(resultado.anosIndemnizados).toBe(11);
    expect(resultado.indemnizacionAnos).toBe(11000000);
  });

  it("debe calcular fecha límite finiquito en 10 días hábiles", () => {
    const input = makeInput({
      fechaTermino: new Date("2026-03-16"), // lunes
    });

    const resultado = calcularFiniquito(input);

    // 10 días hábiles desde lunes 16 marzo → viernes 27 marzo (aprox)
    expect(resultado.fechaLimiteFiniquito).toBeInstanceOf(Date);
    const diff = Math.floor(
      (resultado.fechaLimiteFiniquito.getTime() - new Date("2026-03-16").getTime()) /
        (1000 * 60 * 60 * 24)
    );
    // At least 10 calendar days (10 business = 14 calendar max)
    expect(diff).toBeGreaterThanOrEqual(10);
    expect(diff).toBeLessThanOrEqual(16);
  });
});

describe("DESCRIPCIONES_CAUSALES", () => {
  it("debe tener 12 causales definidas", () => {
    expect(Object.keys(DESCRIPCIONES_CAUSALES)).toHaveLength(12);
  });

  it("solo Art. 161 y Desahucio tienen indemnización por años", () => {
    const conIndem = Object.entries(DESCRIPCIONES_CAUSALES)
      .filter(([, v]) => v.tieneIndemnizacionAnos)
      .map(([k]) => k);
    expect(conIndem).toEqual(
      expect.arrayContaining(["NECESIDADES_EMPRESA", "DESAHUCIO"])
    );
    expect(conIndem).toHaveLength(2);
  });
});
