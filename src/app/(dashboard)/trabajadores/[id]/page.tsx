"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ArrowLeft,
  UserCircle,
  FileText,
  DollarSign,
  Calendar,
  FolderOpen,
  Clock,
  Loader2,
} from "lucide-react";
import { formatRut, formatCLP, formatDate } from "@/lib/utils/format";

interface Props {
  params: Promise<{ id: string }>;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type TrabajadorData = any;

const ESTADO_COLORS: Record<string, string> = {
  ACTIVO: "bg-green-100 text-green-700",
  LICENCIA: "bg-yellow-100 text-yellow-700",
  VACACIONES: "bg-blue-100 text-blue-700",
  DESVINCULADO: "bg-red-100 text-red-700",
};

const TIPO_CONTRATO_LABELS: Record<string, string> = {
  INDEFINIDO: "Indefinido",
  PLAZO_FIJO: "Plazo Fijo",
  OBRA_FAENA: "Obra o Faena",
  PART_TIME: "Part-Time",
};

const ESTADO_CONTRATO_COLORS: Record<string, string> = {
  VIGENTE: "bg-green-100 text-green-700",
  BORRADOR: "bg-gray-100 text-gray-700",
  TERMINADO: "bg-red-100 text-red-700",
  MODIFICADO: "bg-yellow-100 text-yellow-700",
};

export default function TrabajadorDetallePage({ params }: Props) {
  const { id } = use(params);
  const [trabajador, setTrabajador] = useState<TrabajadorData>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchTrabajador = async () => {
      try {
        const res = await fetch(`/api/trabajadores/${id}`);
        const json = await res.json();
        if (json.success) {
          setTrabajador(json.data);
        } else {
          setError(json.error || "Error al cargar trabajador");
        }
      } catch {
        setError("Error de conexión");
      } finally {
        setLoading(false);
      }
    };
    fetchTrabajador();
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-[#1F4E79]" />
      </div>
    );
  }

  if (error || !trabajador) {
    return (
      <div className="space-y-4">
        <Link href="/trabajadores">
          <Button variant="ghost">
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver
          </Button>
        </Link>
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error || "Trabajador no encontrado"}
        </div>
      </div>
    );
  }

  const nombreCompleto = `${trabajador.nombre} ${trabajador.apellidoPaterno} ${trabajador.apellidoMaterno || ""}`.trim();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/trabajadores">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-[#1F4E79]">
              {nombreCompleto}
            </h1>
            <Badge
              className={ESTADO_COLORS[trabajador.estado] || "bg-gray-100"}
            >
              {trabajador.estado}
            </Badge>
          </div>
          <p className="text-gray-500">
            RUT: {formatRut(trabajador.rut)} | Ingreso:{" "}
            {formatDate(new Date(trabajador.fechaIngreso))}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="datos">
        <TabsList className="w-full justify-start">
          <TabsTrigger value="datos" className="gap-2">
            <UserCircle className="h-4 w-4" /> Datos
          </TabsTrigger>
          <TabsTrigger value="contratos" className="gap-2">
            <FileText className="h-4 w-4" /> Contratos
          </TabsTrigger>
          <TabsTrigger value="liquidaciones" className="gap-2">
            <DollarSign className="h-4 w-4" /> Liquidaciones
          </TabsTrigger>
          <TabsTrigger value="vacaciones" className="gap-2">
            <Calendar className="h-4 w-4" /> Vacaciones
          </TabsTrigger>
          <TabsTrigger value="documentos" className="gap-2">
            <FolderOpen className="h-4 w-4" /> Documentos
          </TabsTrigger>
        </TabsList>

        {/* Tab: Datos Personales */}
        <TabsContent value="datos" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Datos Personales</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <InfoRow label="RUT" value={formatRut(trabajador.rut)} />
                <InfoRow label="Nombre" value={trabajador.nombre} />
                <InfoRow label="Apellido Paterno" value={trabajador.apellidoPaterno} />
                <InfoRow label="Apellido Materno" value={trabajador.apellidoMaterno || "—"} />
                <InfoRow label="Fecha Nacimiento" value={formatDate(new Date(trabajador.fechaNacimiento))} />
                <InfoRow label="Sexo" value={trabajador.sexo === "M" ? "Masculino" : "Femenino"} />
                <InfoRow label="Nacionalidad" value={trabajador.nacionalidad} />
                <InfoRow label="Estado Civil" value={trabajador.estadoCivil || "—"} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Contacto y Previsión</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <InfoRow label="Dirección" value={trabajador.direccion || "—"} />
                <InfoRow label="Comuna" value={trabajador.comuna || "—"} />
                <InfoRow label="Teléfono" value={trabajador.telefono || "—"} />
                <InfoRow label="Email" value={trabajador.email || "—"} />
                <div className="my-2 border-t" />
                <InfoRow label="AFP" value={trabajador.afp} />
                <InfoRow label="Salud" value={trabajador.salud} />
                <InfoRow label="Tasa Salud" value={`${(Number(trabajador.tasaSalud) * 100).toFixed(1)}%`} />
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tab: Contratos */}
        <TabsContent value="contratos">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">Contratos</CardTitle>
              <Link href={`/contratos/nuevo?trabajadorId=${id}`}>
                <Button size="sm" className="bg-[#0F6E56] hover:bg-[#0F6E56]/90">
                  Nuevo Contrato
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {trabajador.contratos?.length === 0 ? (
                <p className="py-8 text-center text-gray-400">Sin contratos registrados</p>
              ) : (
                <div className="space-y-3">
                  {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                  {trabajador.contratos?.map((c: any) => (
                    <div key={c.id} className="flex items-center justify-between rounded-lg border p-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-medium">{c.cargo}</p>
                          <Badge className={ESTADO_CONTRATO_COLORS[c.estado] || "bg-gray-100"}>
                            {c.estado}
                          </Badge>
                        </div>
                        <p className="text-sm text-gray-500">
                          {TIPO_CONTRATO_LABELS[c.tipo] || c.tipo} |{" "}
                          {formatDate(new Date(c.fechaInicio))}
                          {c.fechaTermino ? ` — ${formatDate(new Date(c.fechaTermino))}` : " — Indefinido"}
                        </p>
                      </div>
                      <p className="font-semibold text-[#1F4E79]">{formatCLP(Number(c.sueldoBase))}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab: Liquidaciones */}
        <TabsContent value="liquidaciones">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Últimas Liquidaciones</CardTitle>
            </CardHeader>
            <CardContent>
              {trabajador.liquidaciones?.length === 0 ? (
                <p className="py-8 text-center text-gray-400">Sin liquidaciones registradas</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-left text-gray-500">
                        <th className="pb-3 pr-4">Período</th>
                        <th className="pb-3 pr-4">Total Haberes</th>
                        <th className="pb-3 pr-4">Total Descuentos</th>
                        <th className="pb-3 pr-4">Líquido</th>
                        <th className="pb-3">Estado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                      {trabajador.liquidaciones?.map((l: any) => (
                        <tr key={l.id} className="border-b">
                          <td className="py-3 pr-4">{l.periodo}</td>
                          <td className="py-3 pr-4">{formatCLP(Number(l.totalHaberes))}</td>
                          <td className="py-3 pr-4">{formatCLP(Number(l.totalDescuentos))}</td>
                          <td className="py-3 pr-4 font-semibold">{formatCLP(Number(l.liquido))}</td>
                          <td className="py-3">{l.estado}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab: Vacaciones */}
        <TabsContent value="vacaciones">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Vacaciones</CardTitle>
            </CardHeader>
            <CardContent>
              {trabajador.vacaciones?.length === 0 ? (
                <p className="py-8 text-center text-gray-400">Sin vacaciones registradas</p>
              ) : (
                <div className="space-y-3">
                  {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                  {trabajador.vacaciones?.map((v: any) => (
                    <div key={v.id} className="flex items-center justify-between rounded-lg border p-4">
                      <div>
                        <p className="font-medium">
                          {formatDate(new Date(v.fechaDesde))} — {formatDate(new Date(v.fechaHasta))}
                        </p>
                        <p className="text-sm text-gray-500">{v.diasHabiles} días hábiles</p>
                      </div>
                      <Badge>{v.estado}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab: Documentos */}
        <TabsContent value="documentos">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Documentos</CardTitle>
            </CardHeader>
            <CardContent>
              {trabajador.documentos?.length === 0 ? (
                <p className="py-8 text-center text-gray-400">Sin documentos adjuntos</p>
              ) : (
                <div className="space-y-3">
                  {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                  {trabajador.documentos?.map((d: any) => (
                    <div key={d.id} className="flex items-center gap-3 rounded-lg border p-3">
                      <FolderOpen className="h-5 w-5 text-gray-400" />
                      <div>
                        <p className="font-medium">{d.nombre}</p>
                        <p className="text-xs text-gray-400">
                          <Clock className="mr-1 inline h-3 w-3" />
                          {formatDate(new Date(d.createdAt))}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-gray-500">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
