"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { UserPlus, Save, ArrowLeft, Loader2 } from "lucide-react";
import Link from "next/link";
import { formatearRut, limpiarRut, validarRut } from "@/lib/utils/rut";
import {
  AFP_OPTIONS,
  SEXO_OPTIONS,
  ESTADO_CIVIL_OPTIONS,
  NACIONALIDAD_OPTIONS,
  type CrearTrabajadorInput,
} from "@/lib/validations/worker";

export default function NuevoTrabajadorPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
    setError,
  } = useForm<CrearTrabajadorInput>({
    defaultValues: {
      nacionalidad: "Chilena",
      tasaSalud: 0.07,
    },
  });

  const saludValue = watch("salud");

  const handleRutBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (!raw) return;
    const formatted = formatearRut(raw);
    setValue("rut", formatted);
    if (!validarRut(raw)) {
      setError("rut", {
        message: "RUT inválido. Verifique el dígito verificador.",
      });
    }
  };

  const onSubmit = async (data: CrearTrabajadorInput) => {
    setSubmitting(true);
    setServerError("");

    try {
      const nacimiento = new Date(data.fechaNacimiento);
      const hoy = new Date();
      let edad = hoy.getFullYear() - nacimiento.getFullYear();
      const m = hoy.getMonth() - nacimiento.getMonth();
      if (m < 0 || (m === 0 && hoy.getDate() < nacimiento.getDate())) edad--;

      if (edad < 15) {
        setError("fechaNacimiento", {
          message: "El trabajador debe tener al menos 15 años",
        });
        setSubmitting(false);
        return;
      }
      if (edad > 100) {
        setError("fechaNacimiento", {
          message: "Verifique la fecha de nacimiento",
        });
        setSubmitting(false);
        return;
      }

      if (!validarRut(data.rut)) {
        setError("rut", {
          message: "RUT inválido. Verifique el dígito verificador.",
        });
        setSubmitting(false);
        return;
      }

      const payload = {
        ...data,
        rut: limpiarRut(data.rut),
        tasaSalud: Number(data.tasaSalud),
      };

      const res = await fetch("/api/trabajadores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();

      if (!json.success) {
        if (json.details) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          json.details.forEach((d: any) => {
            setError(d.field as keyof CrearTrabajadorInput, {
              message: d.message,
            });
          });
        } else {
          setServerError(json.error || "Error al crear trabajador");
        }
        return;
      }

      router.push("/trabajadores");
    } catch {
      setServerError("Error de conexión. Intente nuevamente.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/trabajadores">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-[#1F4E79]">
            Nuevo Trabajador
          </h1>
          <p className="text-gray-500">
            Ingresa los datos del nuevo empleado
          </p>
        </div>
      </div>

      {serverError && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Sección 1: Datos Personales */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <UserPlus className="h-5 w-5 text-[#1F4E79]" />
              Datos Personales
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="rut">RUT *</Label>
              <Input
                id="rut"
                placeholder="12.345.678-9"
                {...register("rut", { required: "RUT es requerido" })}
                onBlur={handleRutBlur}
              />
              {errors.rut && (
                <p className="text-xs text-red-500">{errors.rut.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="nombre">Nombre *</Label>
              <Input
                id="nombre"
                placeholder="Nombre"
                {...register("nombre", {
                  required: "El nombre es requerido",
                  minLength: { value: 2, message: "Mínimo 2 caracteres" },
                })}
              />
              {errors.nombre && (
                <p className="text-xs text-red-500">{errors.nombre.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="apellidoPaterno">Apellido Paterno *</Label>
              <Input
                id="apellidoPaterno"
                placeholder="Apellido paterno"
                {...register("apellidoPaterno", {
                  required: "El apellido paterno es requerido",
                  minLength: { value: 2, message: "Mínimo 2 caracteres" },
                })}
              />
              {errors.apellidoPaterno && (
                <p className="text-xs text-red-500">
                  {errors.apellidoPaterno.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="apellidoMaterno">Apellido Materno</Label>
              <Input
                id="apellidoMaterno"
                placeholder="Apellido materno"
                {...register("apellidoMaterno")}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="fechaNacimiento">Fecha de Nacimiento *</Label>
              <Input
                id="fechaNacimiento"
                type="date"
                {...register("fechaNacimiento", {
                  required: "La fecha de nacimiento es requerida",
                })}
              />
              {errors.fechaNacimiento && (
                <p className="text-xs text-red-500">
                  {errors.fechaNacimiento.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="sexo">Sexo *</Label>
              <Select
                onValueChange={(v: string | null) => {
                  if (v !== null) setValue("sexo", v as "M" | "F", { shouldValidate: true });
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar" />
                </SelectTrigger>
                <SelectContent>
                  {SEXO_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.sexo && (
                <p className="text-xs text-red-500">{errors.sexo.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="nacionalidad">Nacionalidad</Label>
              <Select
                defaultValue="Chilena"
                onValueChange={(v: string | null) => { if (v !== null) setValue("nacionalidad", v); }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar" />
                </SelectTrigger>
                <SelectContent>
                  {NACIONALIDAD_OPTIONS.map((n) => (
                    <SelectItem key={n} value={n}>
                      {n}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="estadoCivil">Estado Civil</Label>
              <Select onValueChange={(v: string | null) => { if (v !== null) setValue("estadoCivil", v); }}>
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar" />
                </SelectTrigger>
                <SelectContent>
                  {ESTADO_CIVIL_OPTIONS.map((ec) => (
                    <SelectItem key={ec} value={ec}>
                      {ec}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Sección 2: Contacto */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Contacto</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="direccion">Dirección</Label>
              <Input
                id="direccion"
                placeholder="Dirección"
                {...register("direccion")}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="comuna">Comuna</Label>
              <Input
                id="comuna"
                placeholder="Comuna"
                {...register("comuna")}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="telefono">Teléfono</Label>
              <Input
                id="telefono"
                placeholder="+56912345678"
                {...register("telefono")}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="correo@ejemplo.cl"
                {...register("email")}
              />
              {errors.email && (
                <p className="text-xs text-red-500">{errors.email.message}</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Sección 3: Previsión y Laboral */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Previsión y Datos Laborales
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="afp">AFP *</Label>
              <Select
                onValueChange={(v: string | null) => {
                  if (v !== null) setValue("afp", v as (typeof AFP_OPTIONS)[number], { shouldValidate: true });
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar AFP" />
                </SelectTrigger>
                <SelectContent>
                  {AFP_OPTIONS.map((afp) => (
                    <SelectItem key={afp} value={afp}>
                      {afp}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.afp && (
                <p className="text-xs text-red-500">{errors.afp.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="salud">Sistema de Salud *</Label>
              <Select
                onValueChange={(v: string | null) => {
                  if (v !== null) setValue("salud", v as "FONASA" | "Isapre", { shouldValidate: true });
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="FONASA">FONASA</SelectItem>
                  <SelectItem value="Isapre">Isapre</SelectItem>
                </SelectContent>
              </Select>
              {errors.salud && (
                <p className="text-xs text-red-500">{errors.salud.message}</p>
              )}
            </div>

            {saludValue === "Isapre" && (
              <div className="space-y-2">
                <Label htmlFor="tasaSalud">Cotización Isapre (%)</Label>
                <Input
                  id="tasaSalud"
                  type="number"
                  step="0.01"
                  min="7"
                  defaultValue="7"
                  placeholder="7.0"
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    if (!isNaN(val)) {
                      setValue("tasaSalud", val >= 1 ? val / 100 : val);
                    }
                  }}
                />
                {errors.tasaSalud && (
                  <p className="text-xs text-red-500">
                    {errors.tasaSalud.message}
                  </p>
                )}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="fechaIngreso">Fecha de Ingreso *</Label>
              <Input
                id="fechaIngreso"
                type="date"
                {...register("fechaIngreso", {
                  required: "La fecha de ingreso es requerida",
                })}
              />
              {errors.fechaIngreso && (
                <p className="text-xs text-red-500">
                  {errors.fechaIngreso.message}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Botones */}
        <div className="flex justify-end gap-3">
          <Link href="/trabajadores">
            <Button type="button" variant="outline">
              Cancelar
            </Button>
          </Link>
          <Button
            type="submit"
            disabled={submitting}
            className="bg-[#0F6E56] hover:bg-[#0F6E56]/90"
          >
            {submitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Guardando...
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                Guardar Trabajador
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
