"use client";

import { useEffect, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  CalendarDays,
  Clock,
  LogIn,
  LogOut,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Download,
} from "lucide-react";
import { periodoActual, formatPeriodo } from "@/lib/utils/format";

interface Trabajador {
  id: string;
  nombre: string;
  apellidoPaterno: string;
  rut: string;
  estado: string;
}

interface RegistroHoy {
  id: string;
  trabajadorId: string;
  fecha: string;
  entrada: string | null;
  salida: string | null;
  horasOrdinarias: number | null;
  horasExtra: number;
  tipoDia: string;
  trabajador: { id: string; nombre: string; apellidoPaterno: string };
}

interface ResumenTrabajador {
  trabajadorId: string;
  nombre: string;
  rut: string;
  diasTrabajados: number;
  horasOrdinarias: number;
  horasExtra: number;
  inasistencias: number;
  atrasos: number;
  jornadaContratada: number;
}

type Vista = "marcaje" | "resumen";

export default function AsistenciaPage() {
  const { data: session } = useSession();
  const isWorker = session?.user?.role === "WORKER";
  const [vista, setVista] = useState<Vista>("marcaje");
  const [loading, setLoading] = useState(true);
  const [marcando, setMarcando] = useState<string | null>(null);
  const [registrosHoy, setRegistrosHoy] = useState<RegistroHoy[]>([]);
  const [trabajadores, setTrabajadores] = useState<Trabajador[]>([]);
  const [resumen, setResumen] = useState<ResumenTrabajador[]>([]);
  const [periodo, setPeriodo] = useState(periodoActual());

  const hoy = new Date();
  const diasSemana = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
  const meses = [
    "enero", "febrero", "marzo", "abril", "mayo", "junio",
    "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
  ];

  const fetchMarcajeHoy = useCallback(async () => {
    setLoading(true);
    try {
      const todayStr = periodoActual();
      const todayDate = hoy.toISOString().split("T")[0];

      const [regRes, trabRes] = await Promise.all([
        fetch(`/api/asistencia?periodo=${todayStr}`),
        fetch("/api/trabajadores"),
      ]);

      const regJson = await regRes.json();
      const trabJson = await trabRes.json();

      if (trabJson.success) {
        const activos = trabJson.data.filter(
          (t: Trabajador) => t.estado !== "DESVINCULADO"
        );
        setTrabajadores(activos);
      }

      if (regJson.success) {
        const hoyRegs = regJson.data.filter(
          (r: RegistroHoy) =>
            new Date(r.fecha).toISOString().split("T")[0] === todayDate
        );
        setRegistrosHoy(hoyRegs);
      }
    } catch (err) {
      console.error("Error:", err);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchResumen = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/asistencia/resumen?periodo=${periodo}`);
      const json = await res.json();
      if (json.success) setResumen(json.data);
    } catch (err) {
      console.error("Error:", err);
    } finally {
      setLoading(false);
    }
  }, [periodo]);

  useEffect(() => {
    if (vista === "marcaje") fetchMarcajeHoy();
    else fetchResumen();
  }, [vista, fetchMarcajeHoy, fetchResumen]);

  const marcar = async (trabajadorId: string, tipo: "ENTRADA" | "SALIDA") => {
    setMarcando(trabajadorId);
    try {
      const res = await fetch("/api/asistencia/marcar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trabajadorId, tipo }),
      });
      const json = await res.json();
      if (json.success) {
        await fetchMarcajeHoy();
      } else {
        alert(json.error);
      }
    } catch {
      alert("Error al marcar asistencia");
    } finally {
      setMarcando(null);
    }
  };

  const getEstadoTrabajador = (trabajadorId: string) => {
    const reg = registrosHoy.find((r) => r.trabajadorId === trabajadorId);
    if (!reg || !reg.entrada) {
      return { label: "Sin marcar", emoji: "⚠️", color: "text-yellow-600" };
    }
    if (reg.entrada && reg.salida) {
      return { label: "Completa", emoji: "✅", color: "text-green-600" };
    }
    // Working - check for late
    const entradaDate = new Date(reg.entrada);
    const minutos = entradaDate.getHours() * 60 + entradaDate.getMinutes();
    if (minutos > 8 * 60 + 35) {
      const atrasoMin = minutos - (8 * 60 + 30);
      return {
        label: `Atraso (${atrasoMin} min)`,
        emoji: "🟡",
        color: "text-yellow-600",
      };
    }
    return { label: "Trabajando", emoji: "🟢", color: "text-green-600" };
  };

  const cambiarPeriodo = (delta: number) => {
    const [a, m] = periodo.split("-").map(Number);
    const d = new Date(a, m - 1 + delta, 1);
    setPeriodo(
      `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, "0")}`
    );
  };

  const exportarCSV = () => {
    const header =
      "Trabajador,RUT,Días Trabajados,Horas Ordinarias,Horas Extra,Inasistencias,Atrasos,Jornada\n";
    const rows = resumen
      .map(
        (r) =>
          `"${r.nombre}",${r.rut},${r.diasTrabajados},${r.horasOrdinarias},${r.horasExtra},${r.inasistencias},${r.atrasos},${r.jornadaContratada}`
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `asistencia-${periodo}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-[#1F4E79]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1F4E79]">
            {isWorker ? "Mi Asistencia" : "Asistencia"}
          </h1>
          <p className="text-gray-500">
            {vista === "marcaje"
              ? `Hoy, ${diasSemana[hoy.getDay()]} ${hoy.getDate()} de ${meses[hoy.getMonth()]} ${hoy.getFullYear()}`
              : `Resumen ${formatPeriodo(periodo)}`}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant={vista === "marcaje" ? "default" : "outline"}
            size="sm"
            onClick={() => setVista("marcaje")}
            className={vista === "marcaje" ? "bg-[#1F4E79]" : ""}
          >
            <Clock className="mr-1 h-4 w-4" />
            Marcaje
          </Button>
          <Button
            variant={vista === "resumen" ? "default" : "outline"}
            size="sm"
            onClick={() => setVista("resumen")}
            className={vista === "resumen" ? "bg-[#1F4E79]" : ""}
          >
            <CalendarDays className="mr-1 h-4 w-4" />
            Resumen Mensual
          </Button>
        </div>
      </div>

      {/* VISTA: Marcaje del día */}
      {vista === "marcaje" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Clock className="h-5 w-5 text-[#1F4E79]" />
              Marcaje del Día
              <span className="ml-auto text-sm font-normal text-gray-400">
                {hoy.toLocaleTimeString("es-CL", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {trabajadores.length === 0 ? (
              <p className="py-8 text-center text-gray-400">
                No hay trabajadores activos
              </p>
            ) : (
              <div className="space-y-2">
                <div className="hidden sm:grid sm:grid-cols-6 gap-4 px-3 py-2 text-xs font-medium text-gray-500 uppercase">
                  <span className="col-span-2">Trabajador</span>
                  <span>Entrada</span>
                  <span>Salida</span>
                  <span>Horas</span>
                  <span>Estado</span>
                </div>

                {trabajadores.map((t) => {
                  const reg = registrosHoy.find(
                    (r) => r.trabajadorId === t.id
                  );
                  const est = getEstadoTrabajador(t.id);
                  const entrada = reg?.entrada
                    ? new Date(reg.entrada).toLocaleTimeString("es-CL", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : "-";
                  const salida = reg?.salida
                    ? new Date(reg.salida).toLocaleTimeString("es-CL", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : "-";
                  const horas =
                    reg?.salida && reg?.horasOrdinarias != null
                      ? `${(Number(reg.horasOrdinarias) + Number(reg.horasExtra)).toFixed(1)} hrs`
                      : "-";

                  return (
                    <div
                      key={t.id}
                      className="grid grid-cols-1 sm:grid-cols-6 gap-2 sm:gap-4 items-center rounded-lg border p-3"
                    >
                      <div className="col-span-2 font-medium text-sm">
                        {t.nombre} {t.apellidoPaterno}
                      </div>
                      <div className="text-sm text-gray-600">{entrada}</div>
                      <div className="text-sm text-gray-600">{salida}</div>
                      <div className="text-sm text-gray-600">{horas}</div>
                      <div className="flex items-center gap-2">
                        <span className={`text-sm ${est.color}`}>
                          {est.emoji} {est.label}
                        </span>
                        {(!reg || !reg.entrada) && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="ml-auto text-xs"
                            onClick={() => marcar(t.id, "ENTRADA")}
                            disabled={marcando === t.id}
                          >
                            {marcando === t.id ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <LogIn className="mr-1 h-3 w-3" />
                            )}
                            Entrada
                          </Button>
                        )}
                        {reg?.entrada && !reg?.salida && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="ml-auto text-xs"
                            onClick={() => marcar(t.id, "SALIDA")}
                            disabled={marcando === t.id}
                          >
                            {marcando === t.id ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <LogOut className="mr-1 h-3 w-3" />
                            )}
                            Salida
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <p className="mt-4 text-xs text-gray-400">
              {isWorker
                ? "Marca tu entrada y salida directamente desde aquí."
                : "Los trabajadores pueden marcar desde su cuenta en el Portal del Trabajador."}
            </p>
          </CardContent>
        </Card>
      )}

      {/* VISTA: Resumen mensual */}
      {vista === "resumen" && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-base">
                <CalendarDays className="h-5 w-5 text-[#1F4E79]" />
                Resumen Mensual
              </CardTitle>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => cambiarPeriodo(-1)}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="text-sm font-medium min-w-[120px] text-center">
                  {formatPeriodo(periodo)}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => cambiarPeriodo(1)}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="sm" onClick={exportarCSV}>
                  <Download className="mr-1 h-4 w-4" />
                  CSV
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {resumen.length === 0 ? (
              <p className="py-8 text-center text-gray-400">
                No hay datos de asistencia para este período
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-xs text-gray-500 uppercase">
                      <th className="px-3 py-2">Trabajador</th>
                      <th className="px-3 py-2 text-center">Días Trab.</th>
                      <th className="px-3 py-2 text-center">Hrs Ord.</th>
                      <th className="px-3 py-2 text-center">Hrs Extra</th>
                      <th className="px-3 py-2 text-center">Inasist.</th>
                      <th className="px-3 py-2 text-center">Atrasos</th>
                      <th className="px-3 py-2 text-center">Jornada</th>
                    </tr>
                  </thead>
                  <tbody>
                    {resumen.map((r) => (
                      <tr
                        key={r.trabajadorId}
                        className="border-b hover:bg-gray-50"
                      >
                        <td className="px-3 py-2 font-medium">{r.nombre}</td>
                        <td className="px-3 py-2 text-center">
                          {r.diasTrabajados}
                        </td>
                        <td className="px-3 py-2 text-center">
                          {r.horasOrdinarias}
                        </td>
                        <td className="px-3 py-2 text-center">
                          {r.horasExtra > 0 ? (
                            <span className="text-orange-600 font-medium">
                              {r.horasExtra}
                            </span>
                          ) : (
                            "0"
                          )}
                        </td>
                        <td className="px-3 py-2 text-center">
                          {r.inasistencias > 0 ? (
                            <span className="text-red-600 font-medium">
                              {r.inasistencias}
                            </span>
                          ) : (
                            "0"
                          )}
                        </td>
                        <td className="px-3 py-2 text-center">
                          {r.atrasos > 0 ? (
                            <span className="text-yellow-600 font-medium">
                              {r.atrasos}
                            </span>
                          ) : (
                            "0"
                          )}
                        </td>
                        <td className="px-3 py-2 text-center">
                          {r.jornadaContratada} hrs/sem
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 font-medium bg-gray-50">
                      <td className="px-3 py-2">Totales</td>
                      <td className="px-3 py-2 text-center">
                        {resumen.reduce((s, r) => s + r.diasTrabajados, 0)}
                      </td>
                      <td className="px-3 py-2 text-center">
                        {resumen
                          .reduce((s, r) => s + r.horasOrdinarias, 0)
                          .toFixed(1)}
                      </td>
                      <td className="px-3 py-2 text-center">
                        {resumen
                          .reduce((s, r) => s + r.horasExtra, 0)
                          .toFixed(1)}
                      </td>
                      <td className="px-3 py-2 text-center">
                        {resumen.reduce((s, r) => s + r.inasistencias, 0)}
                      </td>
                      <td className="px-3 py-2 text-center">
                        {resumen.reduce((s, r) => s + r.atrasos, 0)}
                      </td>
                      <td className="px-3 py-2 text-center">-</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
