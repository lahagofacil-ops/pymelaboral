import { z } from "zod/v4";

export const TIPO_CONTRATO_OPTIONS = [
  { value: "INDEFINIDO", label: "Indefinido" },
  { value: "PLAZO_FIJO", label: "Plazo Fijo" },
  { value: "OBRA_FAENA", label: "Obra o Faena" },
  { value: "PART_TIME", label: "Part-Time" },
] as const;

export const JORNADA_OPTIONS = [
  { value: "COMPLETA", label: "Jornada Completa" },
  { value: "PARCIAL", label: "Jornada Parcial" },
] as const;

export const crearContratoSchema = z
  .object({
    trabajadorId: z.string().min(1, "Debe seleccionar un trabajador"),
    tipo: z.enum(["INDEFINIDO", "PLAZO_FIJO", "OBRA_FAENA", "PART_TIME"], {
      message: "Debe seleccionar el tipo de contrato",
    }),
    fechaInicio: z.string().min(1, "La fecha de inicio es requerida"),
    fechaTermino: z.string().optional(),
    sueldoBase: z.number().min(1, "El sueldo base debe ser mayor a 0"),
    gratificacion: z.boolean().default(true),
    jornadaTipo: z.enum(["COMPLETA", "PARCIAL"]).default("COMPLETA"),
    horasSemanales: z.number().min(1).max(45).default(42),
    distribucionDias: z.number().min(1).max(6).default(5),
    cargo: z.string().min(1, "El cargo es requerido"),
    funciones: z
      .string()
      .min(10, "Las funciones deben tener al menos 10 caracteres"),
    lugarTrabajo: z.string().min(1, "El lugar de trabajo es requerido"),
    clausulasExtra: z.string().optional(),
  })
  .check((ctx) => {
    const { tipo, fechaTermino, fechaInicio, sueldoBase, horasSemanales } =
      ctx.value;

    // Plazo fijo requiere fecha de término
    if (tipo === "PLAZO_FIJO" && !fechaTermino) {
      ctx.issues.push({
        code: "custom",
        input: ctx.value,
        message: "Los contratos a plazo fijo requieren fecha de término",
        path: ["fechaTermino"],
      });
    }

    // Plazo fijo máximo 1 año
    if (tipo === "PLAZO_FIJO" && fechaTermino && fechaInicio) {
      const inicio = new Date(fechaInicio);
      const termino = new Date(fechaTermino);
      const diffMs = termino.getTime() - inicio.getTime();
      const diffDays = diffMs / (1000 * 60 * 60 * 24);
      if (diffDays > 365) {
        ctx.issues.push({
          code: "custom",
          input: ctx.value,
          message:
            "El contrato a plazo fijo no puede exceder 1 año (Art. 159 N°4)",
          path: ["fechaTermino"],
        });
      }
      if (diffDays < 0) {
        ctx.issues.push({
          code: "custom",
          input: ctx.value,
          message:
            "La fecha de término debe ser posterior a la fecha de inicio",
          path: ["fechaTermino"],
        });
      }
    }

    // Part-time: sueldo proporcional al mínimo
    if (tipo === "PART_TIME") {
      const proporcion = horasSemanales / 42;
      const sueldoMinimoProporcional = Math.round(539000 * proporcion);
      if (sueldoBase < sueldoMinimoProporcional) {
        ctx.issues.push({
          code: "custom",
          input: ctx.value,
          message: `El sueldo mínimo proporcional para ${horasSemanales} horas es $${sueldoMinimoProporcional.toLocaleString("es-CL")}`,
          path: ["sueldoBase"],
        });
      }
    } else {
      // Jornada completa: sueldo >= mínimo
      if (sueldoBase < 539000) {
        ctx.issues.push({
          code: "custom",
          input: ctx.value,
          message:
            "El sueldo base no puede ser inferior al mínimo legal ($539.000)",
          path: ["sueldoBase"],
        });
      }
    }
  });

export type CrearContratoInput = z.infer<typeof crearContratoSchema>;

// Re-export for backward compatibility
export const contractSchema = crearContratoSchema;
export type ContractInput = CrearContratoInput;
