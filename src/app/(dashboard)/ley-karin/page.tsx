"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  ShieldAlert,
  FileText,
  AlertTriangle,
  Loader2,
  Download,
  Copy,
  CheckCircle,
  Clock,
} from "lucide-react";
import { formatFecha } from "@/lib/utils/format";

interface Denuncia {
  id: string;
  fecha: string;
  tipoAcoso: string;
  descripcion: string;
  anonima: boolean;
  estado: string;
  medidasResguardo: string | null;
  resultado: string | null;
  createdAt: string;
}

interface Protocolo {
  existe: boolean;
  fecha?: string;
  canalDenuncia?: string;
}

export default function LeyKarinPage() {
  const [loading, setLoading] = useState(true);
  const [denuncias, setDenuncias] = useState<Denuncia[]>([]);
  const [protocolo, setProtocolo] = useState<Protocolo>({ existe: false });
  const [generando, setGenerando] = useState(false);
  const [copiado, setCopiado] = useState(false);

  // Detail view
  const [selectedDenuncia, setSelectedDenuncia] = useState<Denuncia | null>(null);
  const [formMedidas, setFormMedidas] = useState("");
  const [formResultado, setFormResultado] = useState("");
  const [actualizando, setActualizando] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const denRes = await fetch("/api/karin/denuncias");
      const denJson = await denRes.json();
      if (denJson.success) setDenuncias(denJson.data);

      // Check if protocol exists (check for PROTOCOLO_KARIN document)
      // We'll infer from the denuncias API availability
      setProtocolo({ existe: false }); // Will be updated by protocol generation
    } catch (err) {
      console.error("Error:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const generarProtocolo = async () => {
    setGenerando(true);
    try {
      const res = await fetch("/api/karin/protocolo/generar", {
        method: "POST",
      });
      const json = await res.json();
      if (json.success) {
        setProtocolo({
          existe: true,
          fecha: json.data.fechaGeneracion,
          canalDenuncia: json.data.canalDenuncia,
        });
      } else {
        alert(json.error);
      }
    } catch {
      alert("Error al generar protocolo");
    } finally {
      setGenerando(false);
    }
  };

  const copiarLink = () => {
    const link = `${window.location.origin}${protocolo.canalDenuncia}`;
    navigator.clipboard.writeText(link);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };

  const actualizarDenuncia = async (id: string, estado: string) => {
    setActualizando(true);
    try {
      const res = await fetch(`/api/karin/denuncias/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          estado,
          medidasResguardo: formMedidas || undefined,
          resultado: formResultado || undefined,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setSelectedDenuncia(null);
        await fetchData();
      } else {
        alert(json.error);
      }
    } catch {
      alert("Error al actualizar");
    } finally {
      setActualizando(false);
    }
  };

  const tipoLabel: Record<string, string> = {
    SEXUAL: "Acoso sexual",
    LABORAL: "Acoso laboral",
    VIOLENCIA: "Violencia en el trabajo",
  };

  const estadoConfig: Record<string, { label: string; color: string; emoji: string }> = {
    RECIBIDA: { label: "Recibida", color: "bg-yellow-100 text-yellow-700", emoji: "🟡" },
    EN_INVESTIGACION: { label: "En investigación", color: "bg-blue-100 text-blue-700", emoji: "🔵" },
    RESUELTA: { label: "Resuelta", color: "bg-green-100 text-green-700", emoji: "🟢" },
    DERIVADA: { label: "Derivada", color: "bg-purple-100 text-purple-700", emoji: "🟣" },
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
      <div>
        <h1 className="text-2xl font-bold text-[#1F4E79]">Ley Karin</h1>
        <p className="text-gray-500">
          Protocolo de prevención y gestión de denuncias (Ley 21.643)
        </p>
      </div>

      {/* Estado del protocolo */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldAlert className="h-5 w-5 text-[#1F4E79]" />
            Protocolo de Prevención — Ley Karin (Ley 21.643)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!protocolo.existe ? (
            <div className="space-y-4">
              <div className="flex items-start gap-3 rounded-lg bg-yellow-50 border border-yellow-200 p-4">
                <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5" />
                <div>
                  <p className="font-medium text-yellow-800">
                    Sin protocolo (OBLIGATORIO para todas las empresas)
                  </p>
                  <p className="mt-1 text-sm text-yellow-700">
                    La Ley Karin obliga a TODAS las empresas a tener un protocolo de
                    prevención del acoso sexual, laboral y violencia en el trabajo.
                  </p>
                </div>
              </div>

              <Button
                className="bg-[#1F4E79]"
                onClick={generarProtocolo}
                disabled={generando}
              >
                {generando ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <FileText className="mr-2 h-4 w-4" />
                )}
                Generar protocolo personalizado
              </Button>

              <div className="text-sm text-gray-500 space-y-1">
                <p>El protocolo incluirá:</p>
                <ul className="list-inside list-disc space-y-0.5 ml-2">
                  <li>Definiciones de acoso sexual, laboral y violencia</li>
                  <li>Medidas de prevención</li>
                  <li>Procedimiento de denuncia</li>
                  <li>Medidas de resguardo</li>
                  <li>Procedimiento de investigación</li>
                  <li>Sanciones</li>
                  <li>Canal de denuncia confidencial</li>
                </ul>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <CheckCircle className="h-5 w-5 text-green-600" />
                <div>
                  <p className="font-medium text-green-700">
                    Protocolo vigente
                    {protocolo.fecha && (
                      <span className="font-normal text-gray-500">
                        {" "}(generado el {formatFecha(protocolo.fecha)})
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={generarProtocolo}>
                  Regenerar
                </Button>
              </div>

              {protocolo.canalDenuncia && (
                <div className="rounded-lg border p-3">
                  <p className="text-sm font-medium mb-2">Canal de denuncia:</p>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 rounded bg-gray-100 px-3 py-1.5 text-sm">
                      {typeof window !== "undefined"
                        ? `${window.location.origin}${protocolo.canalDenuncia}`
                        : protocolo.canalDenuncia}
                    </code>
                    <Button variant="outline" size="sm" onClick={copiarLink}>
                      {copiado ? (
                        <CheckCircle className="h-4 w-4 text-green-600" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                  <p className="mt-2 text-xs text-gray-500">
                    Comparte este enlace con tus trabajadores para que puedan
                    realizar denuncias de forma confidencial.
                  </p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Denuncias recibidas */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <FileText className="h-5 w-5 text-[#1F4E79]" />
            Denuncias Recibidas
          </CardTitle>
        </CardHeader>
        <CardContent>
          {denuncias.length === 0 ? (
            <p className="py-8 text-center text-gray-400">
              No hay denuncias registradas
            </p>
          ) : (
            <div className="space-y-2">
              {denuncias.map((d, i) => {
                const est = estadoConfig[d.estado] || estadoConfig.RECIBIDA;
                const numero = `DK-${new Date(d.createdAt).getFullYear()}-${String(denuncias.length - i).padStart(3, "0")}`;

                return (
                  <div
                    key={d.id}
                    className="flex items-center justify-between rounded-lg border p-3 cursor-pointer hover:bg-gray-50"
                    onClick={() => {
                      setSelectedDenuncia(d);
                      setFormMedidas(d.medidasResguardo || "");
                      setFormResultado(d.resultado || "");
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-mono text-gray-500">
                        {numero}
                      </span>
                      <div>
                        <p className="text-sm font-medium">
                          {tipoLabel[d.tipoAcoso] || d.tipoAcoso}
                        </p>
                        <p className="text-xs text-gray-500">
                          {formatFecha(d.createdAt)} —{" "}
                          {d.anonima ? "Anónima" : "Identificada"}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${est.color}`}
                    >
                      {est.emoji} {est.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Detalle de denuncia */}
      {selectedDenuncia && (
        <Card className="border-[#1F4E79]">
          <CardHeader>
            <CardTitle className="text-base flex items-center justify-between">
              <span>Detalle de Denuncia</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedDenuncia(null)}
              >
                Cerrar
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-gray-500 uppercase">Tipo</p>
                <p className="text-sm font-medium">
                  {tipoLabel[selectedDenuncia.tipoAcoso]}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase">Fecha</p>
                <p className="text-sm">{formatFecha(selectedDenuncia.createdAt)}</p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs text-gray-500 uppercase">Descripción</p>
                <p className="text-sm mt-1 rounded bg-gray-50 p-3">
                  {selectedDenuncia.descripcion}
                </p>
              </div>
            </div>

            {/* Timeline */}
            <div className="space-y-2">
              <p className="text-xs text-gray-500 uppercase">Proceso</p>
              <div className="space-y-1.5 text-sm">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  <span>Recibida — {formatFecha(selectedDenuncia.createdAt)}</span>
                </div>
                <div className="flex items-center gap-2">
                  {selectedDenuncia.medidasResguardo ? (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  ) : (
                    <Clock className="h-4 w-4 text-gray-300" />
                  )}
                  <span>Medidas de resguardo adoptadas</span>
                </div>
                <div className="flex items-center gap-2">
                  {selectedDenuncia.estado === "EN_INVESTIGACION" ||
                  selectedDenuncia.estado === "RESUELTA" ? (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  ) : (
                    <Clock className="h-4 w-4 text-gray-300" />
                  )}
                  <span>Investigación en curso</span>
                </div>
                <div className="flex items-center gap-2">
                  {selectedDenuncia.estado === "RESUELTA" ? (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  ) : (
                    <Clock className="h-4 w-4 text-gray-300" />
                  )}
                  <span>Resolución</span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium">
                  Medidas de resguardo tomadas
                </label>
                <textarea
                  className="mt-1 w-full rounded-md border p-2 text-sm"
                  rows={3}
                  value={formMedidas}
                  onChange={(e) => setFormMedidas(e.target.value)}
                  placeholder="Describir las medidas adoptadas..."
                />
              </div>
              <div>
                <label className="text-sm font-medium">Resolución</label>
                <textarea
                  className="mt-1 w-full rounded-md border p-2 text-sm"
                  rows={3}
                  value={formResultado}
                  onChange={(e) => setFormResultado(e.target.value)}
                  placeholder="Resultado de la investigación..."
                />
              </div>

              <div className="flex gap-2">
                {selectedDenuncia.estado === "RECIBIDA" && (
                  <Button
                    size="sm"
                    className="bg-blue-600"
                    onClick={() =>
                      actualizarDenuncia(selectedDenuncia.id, "EN_INVESTIGACION")
                    }
                    disabled={actualizando}
                  >
                    Iniciar Investigación
                  </Button>
                )}
                {selectedDenuncia.estado === "EN_INVESTIGACION" && (
                  <Button
                    size="sm"
                    className="bg-green-600"
                    onClick={() =>
                      actualizarDenuncia(selectedDenuncia.id, "RESUELTA")
                    }
                    disabled={actualizando}
                  >
                    Marcar como Resuelta
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    actualizarDenuncia(selectedDenuncia.id, "DERIVADA")
                  }
                  disabled={actualizando}
                >
                  Derivar a Inspección del Trabajo
                </Button>
              </div>

              <div className="rounded bg-yellow-50 p-2 text-xs text-yellow-700">
                La investigación debe completarse en 30 días desde la recepción
                de la denuncia.
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
