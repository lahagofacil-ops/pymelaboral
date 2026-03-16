import { z } from "zod/v4";

export const payrollSchema = z.object({
  trabajadorId: z.string().min(1, "Debe seleccionar un trabajador"),
  periodo: z.string().regex(/^\d{4}-\d{2}$/, "Formato de periodo inválido (YYYY-MM)"),
  horasExtra: z.number().default(0),
  bonos: z.number().default(0),
  otrosHaberes: z.number().default(0),
  otrosDescuentos: z.number().default(0),
});

export type PayrollInput = z.infer<typeof payrollSchema>;
