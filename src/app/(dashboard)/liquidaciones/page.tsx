"use client";

import { useEffect, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Calculator,
  Loader2,
  FileText,
  Download,
  CheckCircle2,
  BookOpen,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { formatCLP, formatPeriodo, periodoActual, periodoOffset } from "@/lib/utils/format";

interface Liquidacion {
  id: string;
  periodo: string;
  sueldoBase: string;
  totalHaberes: string;
  totalDescuentos: string;
  liquido: string;
  estado: string;
  trabajador: {
    id: string;
    nombre: string;
    apellidoPaterno: string;
    apellidoMaterno: string | null;
    rut: string;
  };
}

const ESTADO_COLORS: Record<string, string> = {
  BORRADOR: "bg-blue-100 text-blue-700",
  VERIFICADA: "bg-yellow-100 text-yellow-700",
  APROBADA: "bg-green-100 text-green-700",
  PAGADA: "bg-gray-100 text-gray-700",
};

const ESTADO_LABELS: Record<string, string> = {
  BORRADOR: "Borrador",
  VERIFICADA: "Verificada",
  APROBADA: "Aprobada",
  PAGADA: "Pagada",
};

export default function LiquidacionesPage() {
  const { data: session } = useSession();
  const isWorker = session?.user?.role === "WORKER";
  const [periodo, setPeriodo] = useState(periodoActual());
  const [liquidaciones, setLiquidaciones] = useState<Liquidacion[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [approving, setApproving] = useState(false);
  const [message, setMessage] = useState("");
  const [modo, setModo] = useState<"periodo" | "trabajador">("periodo");

  const fetchLiquidaciones = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/liquidaciones?periodo=${periodo}`);
      const json = await res.json();
      if (json.success) setLiquidaciones(json.data);
    } catch {
      console.error("Error fetching liquidaciones");
    } finally {
      setLoading(false);
    }
  }, [periodo]);

  useEffect(() => {
    fetchLiquidaciones();
  }, [fetchLiquidaciones]);

  const handleGenerar = async () => {
    setGenerating(true);
    setMessage("");
    try {
      const res = await fetch("/api/liquidaciones/generar-masivo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ periodo }),
      });
      const json = await res.json();
      if (json.success) {
        const d = json.data;
        setMessage(
          `✅ ${d.generadas} liquidaciones generadas. ${d.omitidas > 0 ? `${d.omitidas} omitidas (ya existían).` : ""} ${d.errores.length > 0 ? `${d.errores.length} errores.` : ""}`
        );
        fetchLiquidaciones();
      } else {
        setMessage(`❌ ${json.error}`);
      }
    } catch {
      setMessage("❌ Error de conexión");
    } finally {
      setGenerating(false);
    }
  };

  const handleAprobarTodas = async () => {
    setApproving(true);
    const borradores = liquidaciones.filter((l) => l.estado === "BORRADOR");
    let aprobadas = 0;
    for (const l of borradores) {
      try {
        const res = await fetch(`/api/liquidaciones/${l.id}/aprobar`, {
          method: "PUT",
        });
        const json = await res.json();
        if (json.success) aprobadas++;
      } catch {
        // skip
      }
    }
    setMessage(`✅ ${aprobadas} liquidaciones aprobadas`);
    fetchLiquidaciones();
    setApproving(false);
  };

  const cambiarPeriodo = (offset: number) => {
    const [y, m] = periodo.split("-").map(Number);
    const d = new Date(y, m - 1 + offset, 1);
    setPeriodo(`${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, "0")}`);
  };

  const totales = {
    sueldoBase: liquidaciones.reduce((s, l) => s + Number(l.sueldoBase), 0),
    totalHaberes: liquidaciones.reduce((s, l) => s + Number(l.totalHaberes), 0),
    totalDescuentos: liquidaciones.reduce((s, l) => s + Number(l.totalDescuentos), 0),
    liquido: liquidaciones.reduce((s, l) => s + Number(l.liquido), 0),
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1F4E79]">
            {isWorker ? "Mis Liquidaciones" : "Liquidaciones"}
          </h1>
          <p className="text-gray-500">
            {isWorker ? "Historial de tus remuneraciones" : "Gestiona las liquidaciones de sueldo"}
          </p>
        </div>
        {!isWorker && (
          <div className="flex gap-2">
            <Select
              value={modo}
              onValueChange={(v: string | null) => {
                if (v !== null) setModo(v as "periodo" | "trabajador");
              }}
            >
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="periodo">Por período</SelectItem>
                <SelectItem value="trabajador">Por trabajador</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      {/* Period selector */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={() => cambiarPeriodo(-1)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="min-w-[150px] text-center text-lg font-semibold text-[#1F4E79]">
            {formatPeriodo(periodo)}
          </span>
          <Button variant="ghost" size="icon" onClick={() => cambiarPeriodo(1)}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
        {!isWorker && (
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={handleGenerar}
              disabled={generating}
              className="bg-[#0F6E56] hover:bg-[#0F6E56]/90"
            >
              {generating ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Calculator className="mr-2 h-4 w-4" />
              )}
              Generar liquidaciones
            </Button>
            {liquidaciones.some((l) => l.estado === "BORRADOR") && (
              <Button
                onClick={handleAprobarTodas}
                disabled={approving}
                variant="outline"
              >
                {approving ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                )}
                Aprobar todas
              </Button>
            )}
            {liquidaciones.length > 0 && (
              <Link href={`/liquidaciones/libro?periodo=${periodo}`}>
                <Button variant="outline">
                  <BookOpen className="mr-2 h-4 w-4" /> Libro de remuneraciones
                </Button>
              </Link>
            )}
          </div>
        )}
      </div>

      {message && (
        <div
          className={`rounded-lg border p-3 text-sm ${
            message.startsWith("✅")
              ? "border-green-200 bg-green-50 text-green-700"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {message}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 className="h-8 w-8 animate-spin text-[#1F4E79]" />
        </div>
      ) : liquidaciones.length === 0 ? (
        <Card className="border-dashed border-2 border-[#0F6E56]/30">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Calculator className="mb-4 h-16 w-16 text-[#0F6E56]/50" />
            <h2 className="mb-2 text-xl font-bold text-[#1F4E79]">
              No hay liquidaciones para {formatPeriodo(periodo)}
            </h2>
            <p className="mb-6 max-w-md text-gray-500">
              Se generará una liquidación para cada trabajador activo con contrato
              vigente.
            </p>
            <Button
              onClick={handleGenerar}
              disabled={generating}
              className="bg-[#0F6E56] hover:bg-[#0F6E56]/90"
            >
              {generating ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Calculator className="mr-2 h-4 w-4" />
              )}
              Generar liquidaciones de {formatPeriodo(periodo)}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileText className="h-5 w-5 text-[#1F4E79]" />
              Liquidaciones — {formatPeriodo(periodo)}
              <Badge variant="secondary" className="ml-2">
                {liquidaciones.length} trabajadores
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-gray-500">
                    <th className="pb-3 pr-4">Trabajador</th>
                    <th className="pb-3 pr-4 text-right">Sueldo Base</th>
                    <th className="pb-3 pr-4 text-right">Total Haberes</th>
                    <th className="pb-3 pr-4 text-right">Total Descuentos</th>
                    <th className="pb-3 pr-4 text-right">Líquido</th>
                    <th className="pb-3 pr-4 text-center">Estado</th>
                    <th className="pb-3 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {liquidaciones.map((l) => (
                    <tr key={l.id} className="border-b hover:bg-gray-50">
                      <td className="py-3 pr-4">
                        <div className="font-medium">
                          {l.trabajador.nombre} {l.trabajador.apellidoPaterno}
                        </div>
                        <div className="text-xs text-gray-400">
                          {l.trabajador.rut}
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-right">
                        {formatCLP(Number(l.sueldoBase))}
                      </td>
                      <td className="py-3 pr-4 text-right">
                        {formatCLP(Number(l.totalHaberes))}
                      </td>
                      <td className="py-3 pr-4 text-right text-red-600">
                        -{formatCLP(Number(l.totalDescuentos))}
                      </td>
                      <td className="py-3 pr-4 text-right font-semibold">
                        {formatCLP(Number(l.liquido))}
                      </td>
                      <td className="py-3 pr-4 text-center">
                        <span
                          className={`rounded-full px-2 py-1 text-xs font-medium ${
                            ESTADO_COLORS[l.estado] || "bg-gray-100 text-gray-700"
                          }`}
                        >
                          {ESTADO_LABELS[l.estado] || l.estado}
                        </span>
                      </td>
                      <td className="py-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <Link href={`/liquidaciones/${l.id}`}>
                            <Button variant="ghost" size="sm">
                              <FileText className="h-4 w-4" />
                            </Button>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 bg-gray-50 font-semibold">
                    <td className="py-3 pr-4">TOTALES</td>
                    <td className="py-3 pr-4 text-right">
                      {formatCLP(totales.sueldoBase)}
                    </td>
                    <td className="py-3 pr-4 text-right">
                      {formatCLP(totales.totalHaberes)}
                    </td>
                    <td className="py-3 pr-4 text-right text-red-600">
                      -{formatCLP(totales.totalDescuentos)}
                    </td>
                    <td className="py-3 pr-4 text-right">
                      {formatCLP(totales.liquido)}
                    </td>
                    <td colSpan={2}></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
