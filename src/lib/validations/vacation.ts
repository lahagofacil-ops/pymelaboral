import { z } from "zod/v4";

export const solicitarVacacionSchema = z
  .object({
    trabajadorId: z.string().min(1, "Trabajador es requerido"),
    fechaDesde: z.string().min(1, "Fecha de inicio es obligatoria"),
    fechaHasta: z.string().min(1, "Fecha de término es obligatoria"),
    observacion: z.string().optional(),
  })
  .check((ctx) => {
    if (
      new Date(ctx.value.fechaHasta) <= new Date(ctx.value.fechaDesde)
    ) {
      ctx.issues.push({
        code: "custom",
        input: ctx.value,
        message: "La fecha de término debe ser posterior a la de inicio",
        path: ["fechaHasta"],
      });
    }
  });

export type SolicitarVacacionInput = z.infer<typeof solicitarVacacionSchema>;

export const solicitarPermisoSchema = z.object({
  trabajadorId: z.string().min(1, "Trabajador es requerido"),
  tipo: z.enum([
    "MATRIMONIO",
    "NACIMIENTO_HIJO",
    "FALLECIMIENTO",
    "MUDANZA",
    "EXAMEN_PREVENTIVO",
    "OTRO",
  ]),
  fecha: z.string().min(1, "Fecha es obligatoria"),
  dias: z.number().min(1).max(30),
  conGoce: z.boolean().default(true),
  observacion: z.string().optional(),
});

export type SolicitarPermisoInput = z.infer<typeof solicitarPermisoSchema>;
