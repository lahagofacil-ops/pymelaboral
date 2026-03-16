import { z } from "zod/v4";
import { validarRut } from "@/lib/utils/rut";

export const actualizarEmpresaSchema = z.object({
  razonSocial: z.string().min(2, "Razón social es obligatoria"),
  nombreFantasia: z.string().optional().nullable(),
  giro: z.string().min(2, "Giro es obligatorio"),
  direccion: z.string().min(5, "Dirección es obligatoria"),
  comuna: z.string().min(2, "Comuna es obligatoria"),
  region: z.string().min(2, "Región es obligatoria"),
  telefono: z.string().optional().nullable(),
  email: z.string().email("Email inválido"),

  representanteNombre: z.string().min(2, "Nombre del representante es obligatorio"),
  representanteRut: z.string().refine(validarRut, "RUT del representante inválido"),
  representanteCargo: z.string().default("Gerente General"),

  mutualidad: z.enum(["ACHS", "IST", "MUTUAL_CCHC", "ISL"]),
  tasaMutual: z.number().min(0.0095).max(0.034),
  sistemaGratificacion: z.enum(["ART50", "ART47"]),

  colorPrincipal: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Color inválido").optional(),
});

export type ActualizarEmpresaInput = z.infer<typeof actualizarEmpresaSchema>;

export const invitarUsuarioSchema = z.object({
  email: z.string().email("Email inválido"),
  nombre: z.string().min(2, "Nombre es obligatorio"),
  role: z.enum(["ADMIN", "WORKER"]),
  trabajadorId: z.string().optional(),
});

export type InvitarUsuarioInput = z.infer<typeof invitarUsuarioSchema>;
