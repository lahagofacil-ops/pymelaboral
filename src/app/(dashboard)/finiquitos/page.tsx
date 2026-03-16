"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Calculator,
  FileX,
  Loader2,
  AlertTriangle,
  Download,
  CheckCircle,
} from "lucide-react";
import { formatCLP, formatFecha } from "@/lib/utils/format";
import {
  DESCRIPCIONES_CAUSALES,
  type CausalTermino,
  type ResultadoFiniquito,
} from "@/lib/legal-engine/termination";

interface Trabajador {
  id: string;
  nombre: string;
  apellidoPaterno: string;
  rut: string;
  estado: string;
}

interface Finiquito {
  id: string;
  trabajadorId: string;
  causal: string;
  fechaTermino: string;
  total: number;
  estado: string;
  trabajador: { id: string; nombre: string; apellidoPaterno: string; rut: string };
}

export default function FiniquitosPage() {
  const [loading, setLoading] = useState(true);
  const [trabajadores, setTrabajadores] = useState<Trabajador[]>([]);
  const [finiquitos, setFiniquitos] = useState<Finiquito[]>([]);
  const [procesando, setProcesando] = useState(false);
  const [desvinculacionExitosa, setDesvinculacionExitosa] = useState(false);

  const [simTrabajador, setSimTrabajador] = useState("");
  const [simCausal, setSimCausal] = useState<CausalTermino>("NECESIDADES_EMPRESA");
  const [simResultado, setSimResultado] = useState<{
    trabajador: { nombre: string; rut: string; fechaIngreso: string };
    resultado: ResultadoFiniquito;
  } | null>(null);
  const [simulando, setSimulando] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [trabRes, finRes] = await Promise.all([
        fetch("/api/trabajadores"),
        fetch("/api/finiquitos"),
      ]);
      const trabJson = await trabRes.json();
      const finJson = await finRes.json();

      if (trabJson.success) {
        setTrabajadores(
          trabJson.data.filter((t: Trabajador) => t.estado !== "DESVINCULADO")
        );
      }
      if (finJson.success) setFiniquitos(finJson.data);
    } catch (err) {
      console.error("Error:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const simular = async () => {
    if (!simTrabajador || !simCausal) return;
    setSimulando(true);
    setSimResultado(null);
    try {
      const res = await fetch(
        `/api/finiquitos/simular?trabajadorId=${simTrabajador}&causal=${simCausal}`
      );
      const json = await res.json();
      if (json.success) setSimResultado(json.data);
      else alert(json.error);
    } catch {
      alert("Error al simular");
    } finally {
      setSimulando(false);
    }
  };

  const iniciarDesvinculacion = async () => {
    if (!simTrabajador || !simCausal) return;
    setProcesando(true);
    try {
      const res = await fetch("/api/finiquitos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trabajadorId: simTrabajador,
          causal: simCausal,
          fechaTermino: new Date().toISOString().split("T")[0],
        }),
      });
      const json = await res.json();
      if (json.success) {
        setShowConfirm(false);
        setDesvinculacionExitosa(true);
        await fetchData();
      } else {
        alert(json.error);
      }
    } catch {
      alert("Error al procesar desvinculación");
    } finally {
      setProcesando(false);
    }
  };

  const causalInfo = DESCRIPCIONES_CAUSALES[simCausal];

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-[#1F4E79]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1F4E79]">Finiquitos</h1>
        <p className="text-gray-500">Simulador y gestión de desvinculaciones</p>
      </div>

      {/* Post-desvinculación */}
      {desvinculacionExitosa && simResultado && (
        <Card className="border-green-300 bg-green-50">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <CheckCircle className="h-6 w-6 text-green-600 mt-0.5" />
              <div className="flex-1 space-y-3">
                <p className="font-medium text-green-800">
                  Desvinculación procesada exitosamente
                </p>
                <div className="mt-3 rounded-md bg-yellow-50 border border-yellow-200 p-3 text-sm text-yellow-800">
                  <p className="font-medium">Pendientes:</p>
                  <ul className="mt-1 list-disc list-inside space-y-1">
                    <li>Poner finiquito a disposición antes del {formatFecha(simResultado.resultado.fechaLimiteFiniquito)}</li>
                    <li>Ratificar finiquito ante ministro de fe</li>
                    <li>Comunicar término a la AFC (www.afc.cl) dentro de 10 días</li>
                    <li>Pagar cotizaciones pendientes del último mes</li>
                  </ul>
                </div>
                <Button size="sm" variant="outline" onClick={() => { setDesvinculacionExitosa(false); setSimResultado(null); }}>
                  Cerrar
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Simulador */}
      {!desvinculacionExitosa && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Calculator className="h-5 w-5 text-[#1F4E79]" />
              Simulador de Finiquito
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="mb-4 text-sm text-gray-500">
              Calcula cuánto costaría desvincular a un trabajador.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-sm font-medium">Trabajador</label>
                <select className="mt-1 w-full rounded-md border p-2 text-sm" value={simTrabajador} onChange={(e) => { setSimTrabajador(e.target.value); setSimResultado(null); }}>
                  <option value="">Seleccionar...</option>
                  {trabajadores.map((t) => (
                    <option key={t.id} value={t.id}>{t.nombre} {t.apellidoPaterno}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium">Causal</label>
                <select className="mt-1 w-full rounded-md border p-2 text-sm" value={simCausal} onChange={(e) => { setSimCausal(e.target.value as CausalTermino); setSimResultado(null); }}>
                  {Object.entries(DESCRIPCIONES_CAUSALES).map(([key, info]) => (
                    <option key={key} value={key}>{info.descripcion} ({info.articulo})</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-3 rounded-lg bg-blue-50 p-3 text-sm text-blue-700">
              <strong>{causalInfo.articulo}:</strong> {causalInfo.descripcion}
              {causalInfo.tieneIndemnizacionAnos ? (
                <p className="mt-1 font-medium">→ Debe pagar indemnización por años de servicio</p>
              ) : (
                <p className="mt-1">→ No hay indemnización por años de servicio</p>
              )}
            </div>

            <Button className="mt-4 bg-[#1F4E79]" onClick={simular} disabled={!simTrabajador || simulando}>
              {simulando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Calculator className="mr-2 h-4 w-4" />}
              Simular
            </Button>

            {simResultado && (
              <div className="mt-6 rounded-lg border p-4">
                <h3 className="font-medium text-[#1F4E79] mb-3">
                  Resultado — {simResultado.trabajador.nombre}
                </h3>
                <div className="space-y-2 text-sm">
                  {simResultado.resultado.indemnizacionAnos > 0 && (
                    <div className="flex justify-between">
                      <span>Indemnización por años ({simResultado.resultado.anosIndemnizados} año{simResultado.resultado.anosIndemnizados > 1 ? "s" : ""})</span>
                      <span className="font-medium">{formatCLP(simResultado.resultado.indemnizacionAnos)}</span>
                    </div>
                  )}
                  {simResultado.resultado.indemnizacionAviso > 0 && (
                    <div className="flex justify-between">
                      <span>Indemnización aviso previo</span>
                      <span className="font-medium">{formatCLP(simResultado.resultado.indemnizacionAviso)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Vacaciones proporcionales ({simResultado.resultado.diasVacacionesPendientes} días)</span>
                    <span className="font-medium">{formatCLP(simResultado.resultado.vacacionesProporcionales)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Remuneraciones pendientes ({simResultado.resultado.diasPendientes} días)</span>
                    <span className="font-medium">{formatCLP(simResultado.resultado.remuneracionesPendientes)}</span>
                  </div>
                  {simResultado.resultado.gratificacionProporcional > 0 && (
                    <div className="flex justify-between">
                      <span>Gratificación proporcional</span>
                      <span className="font-medium">{formatCLP(simResultado.resultado.gratificacionProporcional)}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t pt-2 text-base font-bold text-[#1F4E79]">
                    <span>TOTAL FINIQUITO</span>
                    <span>{formatCLP(simResultado.resultado.total)}</span>
                  </div>
                </div>
                <div className="mt-3 rounded bg-yellow-50 p-2 text-xs text-yellow-700">
                  Plazo: poner finiquito a disposición antes del {formatFecha(simResultado.resultado.fechaLimiteFiniquito)} (10 días hábiles)
                </div>
                <Button className="mt-4 bg-red-600 hover:bg-red-700" onClick={() => setShowConfirm(true)}>
                  <FileX className="mr-2 h-4 w-4" />
                  Iniciar proceso de desvinculación
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Confirmación */}
      {showConfirm && simResultado && (
        <Card className="border-red-300">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-6 w-6 text-red-500 mt-0.5" />
              <div className="flex-1">
                <h3 className="font-bold text-red-700">Confirmar Desvinculación</h3>
                <p className="mt-2 text-sm text-gray-600">
                  ¿Estás seguro de desvincular a <strong>{simResultado.trabajador.nombre}</strong>?
                </p>
                <ul className="mt-2 text-sm text-gray-600 list-disc list-inside space-y-1">
                  <li>Terminará su contrato vigente</li>
                  <li>Generará el finiquito por <strong>{formatCLP(simResultado.resultado.total)}</strong></li>
                  <li>Deberás notificar a la AFC en 10 días</li>
                </ul>
                <div className="mt-4 flex gap-2">
                  <Button className="bg-red-600 hover:bg-red-700" onClick={iniciarDesvinculacion} disabled={procesando}>
                    {procesando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileX className="mr-2 h-4 w-4" />}
                    Confirmar
                  </Button>
                  <Button variant="outline" onClick={() => setShowConfirm(false)}>Cancelar</Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Finiquitos procesados */}
      {finiquitos.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileX className="h-5 w-5 text-[#1F4E79]" />
              Finiquitos Procesados
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs text-gray-500 uppercase">
                    <th className="px-3 py-2">Trabajador</th>
                    <th className="px-3 py-2">Causal</th>
                    <th className="px-3 py-2">Fecha Término</th>
                    <th className="px-3 py-2 text-right">Total</th>
                    <th className="px-3 py-2 text-center">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {finiquitos.map((f) => (
                    <tr key={f.id} className="border-b hover:bg-gray-50">
                      <td className="px-3 py-2 font-medium">{f.trabajador.nombre} {f.trabajador.apellidoPaterno}</td>
                      <td className="px-3 py-2 text-xs">{DESCRIPCIONES_CAUSALES[f.causal as CausalTermino]?.articulo || f.causal}</td>
                      <td className="px-3 py-2">{formatFecha(f.fechaTermino)}</td>
                      <td className="px-3 py-2 text-right font-medium">{formatCLP(Number(f.total))}</td>
                      <td className="px-3 py-2 text-center">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${f.estado === "RATIFICADO" ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}`}>
                          {f.estado}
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
