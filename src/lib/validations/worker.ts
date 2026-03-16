import { z } from "zod/v4";
import { validarRut } from "@/lib/utils/rut";

export const AFP_OPTIONS = [
  "Capital",
  "Cuprum",
  "Habitat",
  "Modelo",
  "PlanVital",
  "ProVida",
  "UNO",
] as const;

export const SALUD_OPTIONS = ["FONASA", "Isapre"] as const;

export const SEXO_OPTIONS = [
  { value: "M", label: "Masculino" },
  { value: "F", label: "Femenino" },
] as const;

export const ESTADO_CIVIL_OPTIONS = [
  "Soltero/a",
  "Casado/a",
  "Divorciado/a",
  "Viudo/a",
  "Conviviente Civil",
] as const;

export const NACIONALIDAD_OPTIONS = [
  "Chilena",
  "Argentina",
  "Peruana",
  "Boliviana",
  "Colombiana",
  "Venezolana",
  "Haitiana",
  "Otra",
] as const;

export const crearTrabajadorSchema = z
  .object({
    // Datos personales
    rut: z.string().min(8, "RUT debe tener al menos 8 caracteres"),
    nombre: z.string().min(2, "El nombre debe tener al menos 2 caracteres"),
    apellidoPaterno: z
      .string()
      .min(2, "El apellido paterno debe tener al menos 2 caracteres"),
    apellidoMaterno: z.string().optional(),
    fechaNacimiento: z.string().min(1, "La fecha de nacimiento es requerida"),
    nacionalidad: z.string().default("Chilena"),
    sexo: z.enum(["M", "F"], { message: "Debe seleccionar sexo" }),
    estadoCivil: z.string().optional(),

    // Contacto
    direccion: z.string().optional(),
    comuna: z.string().optional(),
    telefono: z.string().optional(),
    email: z
      .string()
      .optional()
      .transform((v) => (v === "" ? undefined : v))
      .pipe(z.email("Email inválido").optional()),

    // Previsión
    afp: z.enum(AFP_OPTIONS as unknown as [string, ...string[]], {
      message: "Debe seleccionar una AFP",
    }),
    salud: z.enum(["FONASA", "Isapre"], {
      message: "Debe seleccionar sistema de salud",
    }),
    tasaSalud: z.number().min(0.07, "La tasa de salud mínima es 7%").default(0.07),

    // Laboral
    fechaIngreso: z.string().min(1, "La fecha de ingreso es requerida"),
  })
  .check((ctx) => {
    // Validar RUT chileno
    if (!validarRut(ctx.value.rut)) {
      ctx.issues.push({
        code: "custom",
        input: ctx.value,
        message: "RUT inválido. Verifique el dígito verificador.",
        path: ["rut"],
      });
    }

    // Validar edad entre 15 y 100 años
    if (ctx.value.fechaNacimiento) {
      const nacimiento = new Date(ctx.value.fechaNacimiento);
      const hoy = new Date();
      let edad = hoy.getFullYear() - nacimiento.getFullYear();
      const m = hoy.getMonth() - nacimiento.getMonth();
      if (m < 0 || (m === 0 && hoy.getDate() < nacimiento.getDate())) {
        edad--;
      }
      if (edad < 15) {
        ctx.issues.push({
          code: "custom",
          input: ctx.value,
          message: "El trabajador debe tener al menos 15 años",
          path: ["fechaNacimiento"],
        });
      }
      if (edad > 100) {
        ctx.issues.push({
          code: "custom",
          input: ctx.value,
          message: "Verifique la fecha de nacimiento",
          path: ["fechaNacimiento"],
        });
      }
    }

    // Si salud es Isapre, tasaSalud debe ser >= 0.07
    if (ctx.value.salud === "Isapre" && ctx.value.tasaSalud < 0.07) {
      ctx.issues.push({
        code: "custom",
        input: ctx.value,
        message: "La cotización de Isapre debe ser al menos 7%",
        path: ["tasaSalud"],
      });
    }
  });

export type CrearTrabajadorInput = z.infer<typeof crearTrabajadorSchema>;
