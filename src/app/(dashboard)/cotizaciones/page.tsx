"use client";

import { useEffect, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Landmark,
  Loader2,
  Download,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  FileText,
} from "lucide-react";
import {
  formatCLP,
  formatPeriodo,
  formatFecha,
  periodoActual,
} from "@/lib/utils/format";
import { formatRut } from "@/lib/utils/format";
import {
  generarArchivoPrevired,
  type CotizacionPrevired,
} from "@/lib/previred/export";

interface CotizacionRow {
  id: string;
  trabajador: {
    id: string;
    nombre: string;
    apellidoPaterno: string;
    apellidoMaterno: string | null;
    rut: string;
    afp: string;
    salud: string;
  };
  afpTrabajador: number;
  comisionAfp: number;
  salud: number;
  cesantiaTrab: number;
  cesantiaEmp: number;
  sis: number;
  mutual: number;
  aporteReforma: number;
  total: number;
  estadoPrevired: string;
  fechaPago: string | null;
}

interface Resumen {
  periodo: string;
  totalAPagar: number;
  trabajadores: number;
  estado: "pagada" | "pendiente" | "atrasada";
  fechaLimite: string;
  diasRestantes: number;
  multaEstimada: number;
  cotizaciones: CotizacionRow[];
}

const ESTADO_COLORS: Record<string, string> = {
  PENDIENTE: "bg-yellow-100 text-yellow-700",
  DECLARADA: "bg-blue-100 text-blue-700",
  PAGADA: "bg-green-100 text-green-700",
  ATRASADA: "bg-red-100 text-red-700",
};

export default function CotizacionesPage() {
  const [periodo, setPeriodo] = useState(periodoActual());
  const [resumen, setResumen] = useState<Resumen | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [paying, setPaying] = useState(false);
  const [message, setMessage] = useState("");
  const [showPreviredModal, setShowPreviredModal] = useState(false);

  const fetchResumen = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/cotizaciones/resumen?periodo=${periodo}`);
      const json = await res.json();
      if (json.success) setResumen(json.data);
      else setResumen(null);
    } catch {
      setResumen(null);
    } finally {
      setLoading(false);
    }
  }, [periodo]);

  useEffect(() => {
    fetchResumen();
  }, [fetchResumen]);

  const handleGenerar = async () => {
    setGenerating(true);
    setMessage("");
    try {
      const res = await fetch("/api/cotizaciones/generar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ periodo }),
      });
      const json = await res.json();
      if (json.success) {
        setMessage(
          `✅ ${json.data.generadas} cotizaciones generadas. ${json.data.omitidas > 0 ? `${json.data.omitidas} omitidas.` : ""}`
        );
        fetchResumen();
      } else {
        setMessage(`❌ ${json.error}`);
      }
    } catch {
      setMessage("❌ Error de conexión");
    } finally {
      setGenerating(false);
    }
  };

  const handleMarcarPagadas = async () => {
    if (!resumen) return;
    setPaying(true);
    const pendientes = resumen.cotizaciones.filter(
      (c) => c.estadoPrevired !== "PAGADA"
    );
    let pagadas = 0;
    for (const c of pendientes) {
      try {
        const res = await fetch(`/api/cotizaciones/${c.id}/marcar-pagada`, {
          method: "PUT",
        });
        const json = await res.json();
        if (json.success) pagadas++;
      } catch {
        // skip
      }
    }
    setMessage(`✅ ${pagadas} cotizaciones marcadas como pagadas`);
    fetchResumen();
    setPaying(false);
  };

  const handleExportPrevired = () => {
    if (!resumen || resumen.cotizaciones.length === 0) return;

    const data: CotizacionPrevired[] = resumen.cotizaciones.map((c) => ({
      trabajador: {
        rut: c.trabajador.rut,
        nombre: c.trabajador.nombre,
        apellidoPaterno: c.trabajador.apellidoPaterno,
        apellidoMaterno: c.trabajador.apellidoMaterno,
        afp: c.trabajador.afp,
        salud: c.trabajador.salud,
      },
      rentaImponible: c.afpTrabajador / 0.1, // approximate
      afpTrabajador: c.afpTrabajador,
      comisionAfp: c.comisionAfp,
      salud: c.salud,
      cesantiaTrab: c.cesantiaTrab,
      cesantiaEmp: c.cesantiaEmp,
      sis: c.sis,
      mutual: c.mutual,
      aporteReforma: c.aporteReforma,
    }));

    const csv = generarArchivoPrevired(data, periodo);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `previred_${periodo}.csv`;
    link.click();
    URL.revokeObjectURL(url);

    setShowPreviredModal(true);
  };

  const cambiarPeriodo = (offset: number) => {
    const [y, m] = periodo.split("-").map(Number);
    const d = new Date(y, m - 1 + offset, 1);
    setPeriodo(
      `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, "0")}`
    );
  };

  const totales = resumen
    ? {
        afpTrab: resumen.cotizaciones.reduce((s, c) => s + c.afpTrabajador, 0),
        comision: resumen.cotizaciones.reduce((s, c) => s + c.comisionAfp, 0),
        salud: resumen.cotizaciones.reduce((s, c) => s + c.salud, 0),
        cesantiaTrab: resumen.cotizaciones.reduce((s, c) => s + c.cesantiaTrab, 0),
        cesantiaEmp: resumen.cotizaciones.reduce((s, c) => s + c.cesantiaEmp, 0),
        sis: resumen.cotizaciones.reduce((s, c) => s + c.sis, 0),
        mutual: resumen.cotizaciones.reduce((s, c) => s + c.mutual, 0),
        reforma: resumen.cotizaciones.reduce((s, c) => s + c.aporteReforma, 0),
        total: resumen.cotizaciones.reduce((s, c) => s + c.total, 0),
      }
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1F4E79]">
            Cotizaciones Previsionales
          </h1>
          <p className="text-gray-500">
            Declaración y pago de cotizaciones AFP, salud y cesantía
          </p>
        </div>
      </div>

      {/* Period selector */}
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

      {/* Alert for overdue */}
      {resumen && resumen.estado === "atrasada" && (
        <div className="rounded-lg border border-red-300 bg-red-50 p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 text-red-600" />
            <div>
              <p className="font-semibold text-red-700">
                Cotizaciones atrasadas
              </p>
              <p className="text-sm text-red-600">
                Multa estimada: {formatCLP(resumen.multaEstimada)} (0,5 UF por
                trabajador)
              </p>
            </div>
          </div>
        </div>
      )}

      {resumen && resumen.estado === "pendiente" && resumen.diasRestantes <= 5 && resumen.diasRestantes > 0 && (
        <div className="rounded-lg border border-orange-300 bg-orange-50 p-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 text-orange-600" />
            <div>
              <p className="font-semibold text-orange-700">
                Cotizaciones próximas a vencer
              </p>
              <p className="text-sm text-orange-600">
                Quedan {resumen.diasRestantes} días para el plazo de pago (
                {formatFecha(resumen.fechaLimite)})
              </p>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 className="h-8 w-8 animate-spin text-[#1F4E79]" />
        </div>
      ) : !resumen || resumen.cotizaciones.length === 0 ? (
        <Card className="border-dashed border-2 border-[#0F6E56]/30">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Landmark className="mb-4 h-16 w-16 text-[#0F6E56]/50" />
            <h2 className="mb-2 text-xl font-bold text-[#1F4E79]">
              No hay cotizaciones para {formatPeriodo(periodo)}
            </h2>
            <p className="mb-6 max-w-md text-gray-500">
              Primero genera y aprueba las liquidaciones del período, luego podrás
              generar las cotizaciones.
            </p>
            <Button
              onClick={handleGenerar}
              disabled={generating}
              className="bg-[#0F6E56] hover:bg-[#0F6E56]/90"
            >
              {generating ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <FileText className="mr-2 h-4 w-4" />
              )}
              Generar desde liquidaciones
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Summary card */}
          <Card>
            <CardContent className="p-6">
              <div className="grid gap-4 sm:grid-cols-4">
                <div>
                  <p className="text-sm text-gray-500">Total a pagar</p>
                  <p className="text-2xl font-bold text-[#1F4E79]">
                    {formatCLP(resumen.totalAPagar)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Trabajadores</p>
                  <p className="text-2xl font-bold">{resumen.trabajadores}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Estado</p>
                  <Badge
                    className={
                      resumen.estado === "pagada"
                        ? "bg-green-100 text-green-700"
                        : resumen.estado === "atrasada"
                        ? "bg-red-100 text-red-700"
                        : "bg-yellow-100 text-yellow-700"
                    }
                  >
                    {resumen.estado === "pagada"
                      ? "✅ Pagada"
                      : resumen.estado === "atrasada"
                      ? "🔴 Atrasada"
                      : "⚠️ Pendiente"}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Fecha límite</p>
                  <p className="font-semibold">
                    {formatFecha(resumen.fechaLimite)}
                    {resumen.diasRestantes > 0 && (
                      <span className="ml-1 text-sm font-normal text-gray-400">
                        ({resumen.diasRestantes} días)
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  onClick={handleGenerar}
                  disabled={generating}
                  variant="outline"
                  size="sm"
                >
                  {generating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Generar desde liquidaciones
                </Button>
                <Button
                  onClick={handleExportPrevired}
                  variant="outline"
                  size="sm"
                >
                  <Download className="mr-2 h-4 w-4" /> Exportar Previred
                </Button>
                {resumen.cotizaciones.some((c) => c.estadoPrevired !== "PAGADA") && (
                  <Button
                    onClick={handleMarcarPagadas}
                    disabled={paying}
                    size="sm"
                    className="bg-[#0F6E56] hover:bg-[#0F6E56]/90"
                  >
                    {paying ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="mr-2 h-4 w-4" />
                    )}
                    Marcar como pagadas
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Detail table */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Landmark className="h-5 w-5 text-[#1F4E79]" />
                Detalle por trabajador
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b text-left text-gray-500">
                      <th className="pb-2 pr-2">Trabajador</th>
                      <th className="pb-2 pr-2">RUT</th>
                      <th className="pb-2 pr-1 text-right">AFP Trab.</th>
                      <th className="pb-2 pr-1 text-right">Comisión</th>
                      <th className="pb-2 pr-1 text-right">Salud</th>
                      <th className="pb-2 pr-1 text-right">Ces. Trab.</th>
                      <th className="pb-2 pr-1 text-right">Ces. Emp.</th>
                      <th className="pb-2 pr-1 text-right">SIS</th>
                      <th className="pb-2 pr-1 text-right">Mutual</th>
                      <th className="pb-2 pr-1 text-right">Reforma</th>
                      <th className="pb-2 pr-1 text-right font-semibold">Total</th>
                      <th className="pb-2 text-center">Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {resumen.cotizaciones.map((c) => (
                      <tr key={c.id} className="border-b hover:bg-gray-50">
                        <td className="py-2 pr-2 whitespace-nowrap">
                          {c.trabajador.nombre} {c.trabajador.apellidoPaterno}
                        </td>
                        <td className="py-2 pr-2 font-mono text-[11px]">
                          {formatRut(c.trabajador.rut)}
                        </td>
                        <td className="py-2 pr-1 text-right">
                          {formatCLP(c.afpTrabajador)}
                        </td>
                        <td className="py-2 pr-1 text-right">
                          {formatCLP(c.comisionAfp)}
                        </td>
                        <td className="py-2 pr-1 text-right">
                          {formatCLP(c.salud)}
                        </td>
                        <td className="py-2 pr-1 text-right">
                          {formatCLP(c.cesantiaTrab)}
                        </td>
                        <td className="py-2 pr-1 text-right">
                          {formatCLP(c.cesantiaEmp)}
                        </td>
                        <td className="py-2 pr-1 text-right">
                          {formatCLP(c.sis)}
                        </td>
                        <td className="py-2 pr-1 text-right">
                          {formatCLP(c.mutual)}
                        </td>
                        <td className="py-2 pr-1 text-right">
                          {formatCLP(c.aporteReforma)}
                        </td>
                        <td className="py-2 pr-1 text-right font-semibold">
                          {formatCLP(c.total)}
                        </td>
                        <td className="py-2 text-center">
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[10px] font-medium ${
                              ESTADO_COLORS[c.estadoPrevired] || ""
                            }`}
                          >
                            {c.estadoPrevired}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  {totales && (
                    <tfoot>
                      <tr className="border-t-2 bg-gray-50 font-bold text-xs">
                        <td className="py-2 pr-2" colSpan={2}>
                          TOTALES
                        </td>
                        <td className="py-2 pr-1 text-right">
                          {formatCLP(totales.afpTrab)}
                        </td>
                        <td className="py-2 pr-1 text-right">
                          {formatCLP(totales.comision)}
                        </td>
                        <td className="py-2 pr-1 text-right">
                          {formatCLP(totales.salud)}
                        </td>
                        <td className="py-2 pr-1 text-right">
                          {formatCLP(totales.cesantiaTrab)}
                        </td>
                        <td className="py-2 pr-1 text-right">
                          {formatCLP(totales.cesantiaEmp)}
                        </td>
                        <td className="py-2 pr-1 text-right">
                          {formatCLP(totales.sis)}
                        </td>
                        <td className="py-2 pr-1 text-right">
                          {formatCLP(totales.mutual)}
                        </td>
                        <td className="py-2 pr-1 text-right">
                          {formatCLP(totales.reforma)}
                        </td>
                        <td className="py-2 pr-1 text-right">
                          {formatCLP(totales.total)}
                        </td>
                        <td></td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {/* Previred instructions modal */}
      <Dialog open={showPreviredModal} onOpenChange={setShowPreviredModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-[#1F4E79]" />
              Archivo Previred generado
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 text-sm">
            <p className="font-medium">
              Pasos para pagar tus cotizaciones:
            </p>
            <ol className="space-y-2 pl-4">
              <li>1. Ingresa a www.previred.com con tus credenciales</li>
              <li>2. Ve a &quot;Declaración y pago&quot;</li>
              <li>
                3. Sube el archivo{" "}
                <code className="rounded bg-gray-100 px-1 text-xs">
                  previred_{periodo}.csv
                </code>
              </li>
              <li>4. Verifica los montos y confirma el pago</li>
              <li>5. Vuelve aquí y marca las cotizaciones como pagadas</li>
            </ol>
            {resumen && (
              <div className="rounded-lg bg-gray-50 p-3">
                <p>
                  <strong>Total a pagar:</strong>{" "}
                  {formatCLP(resumen.totalAPagar)}
                </p>
                <p>
                  <strong>Trabajadores:</strong> {resumen.trabajadores}
                </p>
                <p>
                  <strong>Período:</strong> {formatPeriodo(periodo)}
                </p>
              </div>
            )}
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={handleExportPrevired}
              >
                <Download className="mr-2 h-4 w-4" /> Descargar archivo
              </Button>
              <Button
                className="flex-1 bg-[#0F6E56] hover:bg-[#0F6E56]/90"
                onClick={() => {
                  handleMarcarPagadas();
                  setShowPreviredModal(false);
                }}
              >
                <CheckCircle2 className="mr-2 h-4 w-4" /> Ya pagué
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
