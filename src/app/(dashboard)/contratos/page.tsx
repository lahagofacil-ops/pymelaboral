"use client";

import { useEffect, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  FileText,
  Plus,
  AlertTriangle,
  Clock,
  Loader2,
} from "lucide-react";
import { formatRut, formatCLP, formatDate } from "@/lib/utils/format";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ContratoData = any;

const TIPO_LABELS: Record<string, string> = {
  INDEFINIDO: "Indefinido",
  PLAZO_FIJO: "Plazo Fijo",
  OBRA_FAENA: "Obra o Faena",
  PART_TIME: "Part-Time",
};

const ESTADO_COLORS: Record<string, string> = {
  VIGENTE: "bg-green-100 text-green-700",
  BORRADOR: "bg-gray-100 text-gray-700",
  TERMINADO: "bg-red-100 text-red-700",
  MODIFICADO: "bg-yellow-100 text-yellow-700",
};

function getAlerts(contrato: ContratoData): string[] {
  const alerts: string[] = [];
  const now = new Date();

  // No escriturado
  if (contrato.estado === "BORRADOR" || contrato.estado === "VIGENTE") {
    if (!contrato.fechaEscrituracion) {
      const fechaInicio = new Date(contrato.fechaInicio);
      const diasDesdeInicio = Math.floor(
        (now.getTime() - fechaInicio.getTime()) / (1000 * 60 * 60 * 24)
      );
      if (diasDesdeInicio > 15) {
        alerts.push("Sin escriturar (excedido plazo legal)");
      } else if (diasDesdeInicio > 10) {
        alerts.push("Próximo a vencer plazo de escrituración");
      }
    }
  }

  // Plazo fijo por vencer
  if (
    contrato.tipo === "PLAZO_FIJO" &&
    contrato.estado === "VIGENTE" &&
    contrato.fechaTermino
  ) {
    const fechaTermino = new Date(contrato.fechaTermino);
    const diasRestantes = Math.floor(
      (fechaTermino.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
    );
    if (diasRestantes < 0) {
      alerts.push("Contrato vencido");
    } else if (diasRestantes <= 30) {
      alerts.push(`Vence en ${diasRestantes} días`);
    }
  }

  return alerts;
}

export default function ContratosPage() {
  const { data: session } = useSession();
  const isWorker = session?.user?.role === "WORKER";
  const [contratos, setContratos] = useState<ContratoData[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchContratos = useCallback(async () => {
    try {
      const res = await fetch("/api/contratos");
      const json = await res.json();
      if (json.success) setContratos(json.data);
    } catch (error) {
      console.error("Error fetching contratos:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchContratos();
  }, [fetchContratos]);

  const contratosConAlertas = contratos.filter(
    (c) => getAlerts(c).length > 0
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1F4E79]">
            {isWorker ? "Mi Contrato" : "Contratos"}
          </h1>
          <p className="text-gray-500">
            {isWorker ? "Detalles de tu contrato de trabajo" : "Gestiona los contratos laborales"}
          </p>
        </div>
        {!isWorker && (
          <Link href="/contratos/nuevo">
            <Button className="bg-[#0F6E56] hover:bg-[#0F6E56]/90">
              <Plus className="mr-2 h-4 w-4" /> Nuevo Contrato
            </Button>
          </Link>
        )}
      </div>

      {/* Alertas */}
      {contratosConAlertas.length > 0 && (
        <Card className="border-orange-200 bg-orange-50">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm text-orange-800">
              <AlertTriangle className="h-4 w-4" /> Alertas de Contratos
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {contratosConAlertas.map((c) => {
              const alerts = getAlerts(c);
              const nombre = c.trabajador
                ? `${c.trabajador.nombre} ${c.trabajador.apellidoPaterno}`
                : "Trabajador";
              return (
                <div
                  key={c.id}
                  className="flex items-center gap-2 text-sm text-orange-700"
                >
                  <Clock className="h-4 w-4 shrink-0" />
                  <span>
                    <strong>{nombre}</strong>: {alerts.join(", ")}
                  </span>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* Tabla */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <FileText className="h-5 w-5" /> Lista de Contratos
            <Badge variant="secondary" className="ml-2">
              {contratos.length}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-[#1F4E79]" />
            </div>
          ) : contratos.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <FileText className="mb-4 h-12 w-12 text-gray-300" />
              <p className="text-lg font-medium text-gray-600">
                No hay contratos registrados
              </p>
              <p className="mb-4 text-sm text-gray-400">
                Crea un contrato para tu primer trabajador
              </p>
              <Link href="/contratos/nuevo">
                <Button className="bg-[#0F6E56] hover:bg-[#0F6E56]/90">
                  <Plus className="mr-2 h-4 w-4" /> Crear Contrato
                </Button>
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-gray-500">
                    <th className="pb-3 pr-4">Trabajador</th>
                    <th className="pb-3 pr-4">Tipo</th>
                    <th className="hidden pb-3 pr-4 md:table-cell">Inicio</th>
                    <th className="hidden pb-3 pr-4 md:table-cell">Término</th>
                    <th className="pb-3 pr-4">Estado</th>
                    <th className="hidden pb-3 lg:table-cell">Sueldo Base</th>
                    <th className="pb-3">Alertas</th>
                  </tr>
                </thead>
                <tbody>
                  {contratos.map((c) => {
                    const alerts = getAlerts(c);
                    const nombre = c.trabajador
                      ? `${c.trabajador.nombre} ${c.trabajador.apellidoPaterno}`
                      : "—";
                    const rut = c.trabajador
                      ? formatRut(c.trabajador.rut)
                      : "";
                    return (
                      <tr key={c.id} className="border-b hover:bg-gray-50">
                        <td className="py-3 pr-4">
                          <div>
                            <p className="font-medium">{nombre}</p>
                            <p className="text-xs text-gray-400">{rut}</p>
                          </div>
                        </td>
                        <td className="py-3 pr-4">
                          {TIPO_LABELS[c.tipo] || c.tipo}
                        </td>
                        <td className="hidden py-3 pr-4 md:table-cell">
                          {formatDate(new Date(c.fechaInicio))}
                        </td>
                        <td className="hidden py-3 pr-4 md:table-cell">
                          {c.fechaTermino
                            ? formatDate(new Date(c.fechaTermino))
                            : "—"}
                        </td>
                        <td className="py-3 pr-4">
                          <span
                            className={`rounded-full px-2 py-1 text-xs ${ESTADO_COLORS[c.estado] || "bg-gray-100"}`}
                          >
                            {c.estado}
                          </span>
                        </td>
                        <td className="hidden py-3 lg:table-cell">
                          {formatCLP(Number(c.sueldoBase))}
                        </td>
                        <td className="py-3">
                          {alerts.length > 0 ? (
                            <div className="space-y-1">
                              {alerts.map((a, i) => (
                                <span
                                  key={i}
                                  className="block rounded bg-orange-100 px-2 py-0.5 text-xs text-orange-700"
                                >
                                  {a}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-xs text-gray-400">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
