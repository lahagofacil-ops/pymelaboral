"use client";

import { useEffect, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Umbrella,
  Calendar,
  ClipboardList,
  Loader2,
  Check,
  X,
  Plus,
  FileText,
} from "lucide-react";
import { formatFecha, formatCLP } from "@/lib/utils/format";
import { PERMISOS_LEGALES, type TipoPermisoLegal } from "@/lib/legal-engine/vacation";

interface Trabajador {
  id: string;
  nombre: string;
  apellidoPaterno: string;
  rut: string;
  fechaIngreso: string;
  estado: string;
}

interface SaldoVacaciones {
  trabajadorId: string;
  nombre: string;
  antiguedadAnos: number;
  antiguedadMeses: number;
  diasBase: number;
  diasProgresivos: number;
  diasTomados: number;
  diasPendientes: number;
  esProporcional: boolean;
  diasProporcionales: number;
}

interface Vacacion {
  id: string;
  trabajadorId: string;
  fechaDesde: string;
  fechaHasta: string;
  diasHabiles: number;
  estado: string;
  observacion: string | null;
  trabajador: { id: string; nombre: string; apellidoPaterno: string };
}

interface Permiso {
  id: string;
  trabajadorId: string;
  tipo: string;
  fecha: string;
  dias: number;
  conGoce: boolean;
  estado: string;
  observacion: string | null;
  trabajador: { id: string; nombre: string; apellidoPaterno: string };
}

export default function VacacionesPage() {
  const { data: session } = useSession();
  const isWorker = session?.user?.role === "WORKER";
  const [loading, setLoading] = useState(true);
  const [trabajadores, setTrabajadores] = useState<Trabajador[]>([]);
  const [saldos, setSaldos] = useState<SaldoVacaciones[]>([]);
  const [vacaciones, setVacaciones] = useState<Vacacion[]>([]);
  const [permisos, setPermisos] = useState<Permiso[]>([]);
  const [showNuevaVacacion, setShowNuevaVacacion] = useState(false);
  const [showNuevoPermiso, setShowNuevoPermiso] = useState(false);
  const [procesando, setProcesando] = useState(false);

  // Form state
  const [formTrabajador, setFormTrabajador] = useState("");
  const [formDesde, setFormDesde] = useState("");
  const [formHasta, setFormHasta] = useState("");
  const [formObs, setFormObs] = useState("");
  const [formPermisoTrabajador, setFormPermisoTrabajador] = useState("");
  const [formPermisoTipo, setFormPermisoTipo] = useState<TipoPermisoLegal>("MATRIMONIO");
  const [formPermisoFecha, setFormPermisoFecha] = useState("");
  const [formPermisoDias, setFormPermisoDias] = useState(5);
  const [formPermisoGoce, setFormPermisoGoce] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [trabRes, vacRes, permRes] = await Promise.all([
        fetch("/api/trabajadores"),
        fetch("/api/vacaciones"),
        fetch("/api/permisos"),
      ]);

      const trabJson = await trabRes.json();
      const vacJson = await vacRes.json();
      const permJson = await permRes.json();

      if (trabJson.success) {
        const activos = trabJson.data.filter(
          (t: Trabajador) => t.estado !== "DESVINCULADO"
        );
        setTrabajadores(activos);

        // Fetch saldos for each worker
        const saldoPromises = activos.map(async (t: Trabajador) => {
          try {
            const res = await fetch(`/api/vacaciones/saldo/${t.id}`);
            const json = await res.json();
            if (json.success) {
              return {
                trabajadorId: t.id,
                nombre: `${t.nombre} ${t.apellidoPaterno}`,
                ...json.data,
              };
            }
          } catch {
            // ignore
          }
          return null;
        });

        const saldosData = (await Promise.all(saldoPromises)).filter(Boolean);
        setSaldos(saldosData as SaldoVacaciones[]);
      }

      if (vacJson.success) setVacaciones(vacJson.data);
      if (permJson.success) setPermisos(permJson.data);
    } catch (err) {
      console.error("Error:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const solicitarVacacion = async () => {
    if (!formTrabajador || !formDesde || !formHasta) return;
    setProcesando(true);
    try {
      const res = await fetch("/api/vacaciones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trabajadorId: formTrabajador,
          fechaDesde: formDesde,
          fechaHasta: formHasta,
          observacion: formObs || undefined,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setShowNuevaVacacion(false);
        setFormTrabajador("");
        setFormDesde("");
        setFormHasta("");
        setFormObs("");
        await fetchData();
      } else {
        alert(json.error);
      }
    } catch {
      alert("Error al solicitar vacaciones");
    } finally {
      setProcesando(false);
    }
  };

  const registrarPermiso = async () => {
    if (!formPermisoTrabajador || !formPermisoFecha) return;
    setProcesando(true);
    try {
      const res = await fetch("/api/permisos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trabajadorId: formPermisoTrabajador,
          tipo: formPermisoTipo,
          fecha: formPermisoFecha,
          dias: formPermisoDias,
          conGoce: formPermisoGoce,
        }),
      });
      const json = await res.json();
      if (json.success) {
        // Auto-approve legal permits
        const permisoInfo = PERMISOS_LEGALES[formPermisoTipo];
        if (permisoInfo.irrenunciable) {
          await fetch(`/api/permisos/${json.data.id}/aprobar`, {
            method: "PUT",
          });
        }
        setShowNuevoPermiso(false);
        setFormPermisoTrabajador("");
        setFormPermisoFecha("");
        await fetchData();
      } else {
        alert(json.error);
      }
    } catch {
      alert("Error al registrar permiso");
    } finally {
      setProcesando(false);
    }
  };

  const aprobarVacacion = async (id: string) => {
    setProcesando(true);
    try {
      const res = await fetch(`/api/vacaciones/${id}/aprobar`, { method: "PUT" });
      const json = await res.json();
      if (json.success) await fetchData();
      else alert(json.error);
    } catch {
      alert("Error al aprobar");
    } finally {
      setProcesando(false);
    }
  };

  const rechazarVacacion = async (id: string) => {
    setProcesando(true);
    try {
      const res = await fetch(`/api/vacaciones/${id}/rechazar`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ motivo: "Rechazada por el empleador" }),
      });
      const json = await res.json();
      if (json.success) await fetchData();
      else alert(json.error);
    } catch {
      alert("Error al rechazar");
    } finally {
      setProcesando(false);
    }
  };

  const pendientes = vacaciones.filter((v) => v.estado === "PENDIENTE");
  const historial = [...vacaciones.filter((v) => v.estado !== "PENDIENTE")];

  const formatAntiguedad = (s: SaldoVacaciones) => {
    if (s.antiguedadAnos >= 1) {
      const m = s.antiguedadMeses % 12;
      return `${s.antiguedadAnos} año${s.antiguedadAnos > 1 ? "s" : ""}${m > 0 ? ` ${m}m` : ""}`;
    }
    return `${s.antiguedadMeses} meses`;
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
            {isWorker ? "Mis Vacaciones" : "Vacaciones y Permisos"}
          </h1>
          <p className="text-gray-500">
            {isWorker ? "Tu saldo y solicitudes de vacaciones" : "Gestión de vacaciones, licencias y permisos legales"}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            className="bg-[#1F4E79]"
            onClick={() => setShowNuevaVacacion(true)}
          >
            <Calendar className="mr-1 h-4 w-4" />
            Solicitar Vacaciones
          </Button>
          {!isWorker && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowNuevoPermiso(true)}
            >
              <FileText className="mr-1 h-4 w-4" />
              Registrar Permiso
            </Button>
          )}
        </div>
      </div>

      {/* Saldos de vacaciones */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Umbrella className="h-5 w-5 text-[#1F4E79]" />
            Saldos de Vacaciones
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-gray-500 uppercase">
                  <th className="px-3 py-2">Trabajador</th>
                  <th className="px-3 py-2 text-center">Antigüedad</th>
                  <th className="px-3 py-2 text-center">Base</th>
                  <th className="px-3 py-2 text-center">Progr.</th>
                  <th className="px-3 py-2 text-center">Tomados</th>
                  <th className="px-3 py-2 text-center">Pendientes</th>
                </tr>
              </thead>
              <tbody>
                {saldos.map((s) => (
                  <tr key={s.trabajadorId} className="border-b hover:bg-gray-50">
                    <td className="px-3 py-2 font-medium">{s.nombre}</td>
                    <td className="px-3 py-2 text-center">{formatAntiguedad(s)}</td>
                    <td className="px-3 py-2 text-center">{s.diasBase}</td>
                    <td className="px-3 py-2 text-center">{s.diasProgresivos}</td>
                    <td className="px-3 py-2 text-center">{s.diasTomados}</td>
                    <td className="px-3 py-2 text-center">
                      {s.esProporcional ? (
                        <span className="text-gray-500">
                          Proporcional ({Math.round(s.diasProporcionales)} días)
                        </span>
                      ) : (
                        <span className="font-medium text-[#1F4E79]">
                          {s.diasPendientes} días
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Solicitudes pendientes */}
      {pendientes.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ClipboardList className="h-5 w-5 text-[#1F4E79]" />
              Solicitudes por Aprobar
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {pendientes.map((v) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between rounded-lg border p-3"
                >
                  <div>
                    <p className="font-medium text-sm">
                      {v.trabajador.nombre} {v.trabajador.apellidoPaterno}
                    </p>
                    <p className="text-xs text-gray-500">
                      {formatFecha(v.fechaDesde)} — {formatFecha(v.fechaHasta)} (
                      {v.diasHabiles} días hábiles)
                    </p>
                  </div>
                  {!isWorker ? (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        className="bg-green-600 hover:bg-green-700"
                        onClick={() => aprobarVacacion(v.id)}
                        disabled={procesando}
                      >
                        <Check className="mr-1 h-3 w-3" />
                        Aprobar
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-red-600 border-red-300"
                        onClick={() => rechazarVacacion(v.id)}
                        disabled={procesando}
                      >
                        <X className="mr-1 h-3 w-3" />
                        Rechazar
                      </Button>
                    </div>
                  ) : (
                    <span className="rounded-full bg-yellow-100 px-2 py-1 text-xs font-medium text-yellow-700">
                      Pendiente
                    </span>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Modal nueva vacación */}
      {showNuevaVacacion && (
        <Card className="border-[#1F4E79]">
          <CardHeader>
            <CardTitle className="text-base">Solicitar Vacaciones</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-sm font-medium">Trabajador</label>
                <select
                  className="mt-1 w-full rounded-md border p-2 text-sm"
                  value={formTrabajador}
                  onChange={(e) => setFormTrabajador(e.target.value)}
                >
                  <option value="">Seleccionar...</option>
                  {trabajadores.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nombre} {t.apellidoPaterno}
                    </option>
                  ))}
                </select>
              </div>
              <div />
              <div>
                <label className="text-sm font-medium">Desde</label>
                <input
                  type="date"
                  className="mt-1 w-full rounded-md border p-2 text-sm"
                  value={formDesde}
                  onChange={(e) => setFormDesde(e.target.value)}
                />
              </div>
              <div>
                <label className="text-sm font-medium">Hasta</label>
                <input
                  type="date"
                  className="mt-1 w-full rounded-md border p-2 text-sm"
                  value={formHasta}
                  onChange={(e) => setFormHasta(e.target.value)}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-sm font-medium">
                  Observación (opcional)
                </label>
                <input
                  type="text"
                  className="mt-1 w-full rounded-md border p-2 text-sm"
                  value={formObs}
                  onChange={(e) => setFormObs(e.target.value)}
                />
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <Button
                size="sm"
                className="bg-[#1F4E79]"
                onClick={solicitarVacacion}
                disabled={procesando}
              >
                {procesando ? (
                  <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="mr-1 h-4 w-4" />
                )}
                Solicitar
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowNuevaVacacion(false)}
              >
                Cancelar
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Modal nuevo permiso */}
      {showNuevoPermiso && (
        <Card className="border-[#1F4E79]">
          <CardHeader>
            <CardTitle className="text-base">Registrar Permiso</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-sm font-medium">Trabajador</label>
                <select
                  className="mt-1 w-full rounded-md border p-2 text-sm"
                  value={formPermisoTrabajador}
                  onChange={(e) => setFormPermisoTrabajador(e.target.value)}
                >
                  <option value="">Seleccionar...</option>
                  {trabajadores.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nombre} {t.apellidoPaterno}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium">Tipo de Permiso</label>
                <select
                  className="mt-1 w-full rounded-md border p-2 text-sm"
                  value={formPermisoTipo}
                  onChange={(e) => {
                    const tipo = e.target.value as TipoPermisoLegal;
                    setFormPermisoTipo(tipo);
                    const info = PERMISOS_LEGALES[tipo];
                    setFormPermisoDias(info.dias >= 1 ? info.dias : 1);
                    setFormPermisoGoce(info.conGoce);
                  }}
                >
                  {Object.entries(PERMISOS_LEGALES).map(([key, info]) => (
                    <option key={key} value={key}>
                      {info.descripcion}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium">Fecha</label>
                <input
                  type="date"
                  className="mt-1 w-full rounded-md border p-2 text-sm"
                  value={formPermisoFecha}
                  onChange={(e) => setFormPermisoFecha(e.target.value)}
                />
              </div>
              <div>
                <label className="text-sm font-medium">Días</label>
                <input
                  type="number"
                  className="mt-1 w-full rounded-md border p-2 text-sm"
                  value={formPermisoDias}
                  onChange={(e) => setFormPermisoDias(Number(e.target.value))}
                  min={1}
                  max={30}
                />
              </div>
            </div>

            {PERMISOS_LEGALES[formPermisoTipo].irrenunciable && (
              <div className="mt-3 rounded-lg bg-blue-50 p-3 text-sm text-blue-700">
                Este permiso es un derecho legal irrenunciable. El trabajador
                tiene{" "}
                <strong>
                  {PERMISOS_LEGALES[formPermisoTipo].dias} día
                  {PERMISOS_LEGALES[formPermisoTipo].dias > 1 ? "s" : ""} con
                  goce de sueldo
                </strong>
                .
              </div>
            )}

            <div className="mt-4 flex gap-2">
              <Button
                size="sm"
                className="bg-[#1F4E79]"
                onClick={registrarPermiso}
                disabled={procesando}
              >
                {procesando ? (
                  <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="mr-1 h-4 w-4" />
                )}
                Registrar
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowNuevoPermiso(false)}
              >
                Cancelar
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Permisos recientes */}
      {permisos.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileText className="h-5 w-5 text-[#1F4E79]" />
              Permisos Registrados
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs text-gray-500 uppercase">
                    <th className="px-3 py-2">Trabajador</th>
                    <th className="px-3 py-2">Tipo</th>
                    <th className="px-3 py-2">Fecha</th>
                    <th className="px-3 py-2 text-center">Días</th>
                    <th className="px-3 py-2 text-center">Goce</th>
                    <th className="px-3 py-2 text-center">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {permisos.slice(0, 20).map((p) => (
                    <tr key={p.id} className="border-b hover:bg-gray-50">
                      <td className="px-3 py-2">
                        {p.trabajador.nombre} {p.trabajador.apellidoPaterno}
                      </td>
                      <td className="px-3 py-2 text-xs">
                        {p.tipo.replace(/_/g, " ")}
                      </td>
                      <td className="px-3 py-2">{formatFecha(p.fecha)}</td>
                      <td className="px-3 py-2 text-center">{p.dias}</td>
                      <td className="px-3 py-2 text-center">
                        {p.conGoce ? "Sí" : "No"}
                      </td>
                      <td className="px-3 py-2 text-center">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                            p.estado === "APROBADA"
                              ? "bg-green-100 text-green-700"
                              : p.estado === "PENDIENTE"
                              ? "bg-yellow-100 text-yellow-700"
                              : "bg-red-100 text-red-700"
                          }`}
                        >
                          {p.estado}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Historial de vacaciones */}
      {historial.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Calendar className="h-5 w-5 text-[#1F4E79]" />
              Historial de Vacaciones
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs text-gray-500 uppercase">
                    <th className="px-3 py-2">Trabajador</th>
                    <th className="px-3 py-2">Desde</th>
                    <th className="px-3 py-2">Hasta</th>
                    <th className="px-3 py-2 text-center">Días Háb.</th>
                    <th className="px-3 py-2 text-center">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {historial.map((v) => (
                    <tr key={v.id} className="border-b hover:bg-gray-50">
                      <td className="px-3 py-2">
                        {v.trabajador.nombre} {v.trabajador.apellidoPaterno}
                      </td>
                      <td className="px-3 py-2">{formatFecha(v.fechaDesde)}</td>
                      <td className="px-3 py-2">{formatFecha(v.fechaHasta)}</td>
                      <td className="px-3 py-2 text-center">{v.diasHabiles}</td>
                      <td className="px-3 py-2 text-center">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                            v.estado === "APROBADA"
                              ? "bg-green-100 text-green-700"
                              : "bg-red-100 text-red-700"
                          }`}
                        >
                          {v.estado}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
