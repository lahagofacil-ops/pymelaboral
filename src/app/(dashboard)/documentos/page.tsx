"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  FolderOpen,
  FileText,
  ShieldAlert,
  Link2,
  Loader2,
  Download,
  CheckCircle,
  AlertTriangle,
} from "lucide-react";
import { formatFecha } from "@/lib/utils/format";
import { generarPDFRIOHS } from "@/lib/pdf/riohs-pdf";
import type { RIOHSInput } from "@/lib/pdf/riohs-pdf";

interface Documento {
  id: string;
  tipo: string;
  nombre: string;
  createdAt: string;
}

const TIPO_LABELS: Record<string, string> = {
  RIOHS: "Reglamento Interno",
  PROTOCOLO_KARIN: "Protocolo Ley Karin",
  CONTRATO: "Contrato",
  LIQUIDACION: "Liquidación",
  FINIQUITO: "Finiquito",
  OTRO: "Otro",
};

const TIPO_COLORS: Record<string, string> = {
  RIOHS: "bg-blue-100 text-blue-700",
  PROTOCOLO_KARIN: "bg-purple-100 text-purple-700",
  CONTRATO: "bg-green-100 text-green-700",
  default: "bg-gray-100 text-gray-700",
};

export default function DocumentosPage() {
  const [loading, setLoading] = useState(true);
  const [documentos, setDocumentos] = useState<Documento[]>([]);
  const [generandoRIOHS, setGenerandoRIOHS] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/documentos");
      const json = await res.json();
      if (json.success) setDocumentos(json.data);
    } catch (err) {
      console.error("Error:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const tieneRIOHS = documentos.some((d) => d.tipo === "RIOHS");
  const tieneKarin = documentos.some((d) => d.tipo === "PROTOCOLO_KARIN");

  const generarRIOHS = async () => {
    setGenerandoRIOHS(true);
    try {
      const res = await fetch("/api/documentos/riohs/generar", { method: "POST" });
      const json = await res.json();
      if (json.success) {
        const data = json.data as RIOHSInput & { documentoId: string };
        const doc = generarPDFRIOHS(data);
        doc.save(`RIOHS_${data.empresa.razonSocial.replace(/\s+/g, "_")}.pdf`);
        await fetchData();
      } else {
        alert(json.error);
      }
    } catch {
      alert("Error al generar RIOHS");
    } finally {
      setGenerandoRIOHS(false);
    }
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
        <h1 className="text-2xl font-bold text-[#1F4E79]">Documentos</h1>
        <p className="text-gray-500">Documentos legales de la empresa</p>
      </div>

      {/* Documentos obligatorios */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {/* RIOHS */}
        <Card className={!tieneRIOHS ? "border-yellow-300" : "border-green-300"}>
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <FileText className={`h-8 w-8 ${tieneRIOHS ? "text-green-500" : "text-yellow-500"}`} />
              <div className="flex-1">
                <h3 className="font-medium">Reglamento Interno (RIOHS)</h3>
                {tieneRIOHS ? (
                  <>
                    <p className="text-xs text-green-600 flex items-center gap-1 mt-1">
                      <CheckCircle className="h-3 w-3" /> Generado el {formatFecha(documentos.find((d) => d.tipo === "RIOHS")!.createdAt)}
                    </p>
                    <Button size="sm" variant="outline" className="mt-2" onClick={generarRIOHS} disabled={generandoRIOHS}>
                      {generandoRIOHS ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : <Download className="mr-1 h-3 w-3" />}
                      Regenerar PDF
                    </Button>
                  </>
                ) : (
                  <>
                    <p className="text-xs text-yellow-600 flex items-center gap-1 mt-1">
                      <AlertTriangle className="h-3 w-3" /> No generado — Obligatorio si tienes 10+ trabajadores
                    </p>
                    <Button size="sm" className="mt-2 bg-[#1F4E79]" onClick={generarRIOHS} disabled={generandoRIOHS}>
                      {generandoRIOHS ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : <FileText className="mr-1 h-3 w-3" />}
                      Generar RIOHS
                    </Button>
                  </>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Protocolo Karin */}
        <Card className={!tieneKarin ? "border-yellow-300" : "border-green-300"}>
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <ShieldAlert className={`h-8 w-8 ${tieneKarin ? "text-green-500" : "text-yellow-500"}`} />
              <div className="flex-1">
                <h3 className="font-medium">Protocolo Ley Karin</h3>
                {tieneKarin ? (
                  <p className="text-xs text-green-600 flex items-center gap-1 mt-1">
                    <CheckCircle className="h-3 w-3" /> Generado el {formatFecha(documentos.find((d) => d.tipo === "PROTOCOLO_KARIN")!.createdAt)}
                  </p>
                ) : (
                  <p className="text-xs text-yellow-600 flex items-center gap-1 mt-1">
                    <AlertTriangle className="h-3 w-3" /> No generado — Ve a Ley Karin para generarlo
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Canal de denuncia */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <Link2 className="h-8 w-8 text-[#1F4E79]" />
              <div className="flex-1">
                <h3 className="font-medium">Canal de Denuncia</h3>
                <p className="text-xs text-gray-500 mt-1">Comparte este link con tus trabajadores</p>
                <Button size="sm" variant="outline" className="mt-2" onClick={() => {
                  navigator.clipboard.writeText(`${window.location.origin}/denuncia/empresa-id`);
                  alert("Link copiado al portapapeles");
                }}>
                  <Link2 className="mr-1 h-3 w-3" /> Copiar link
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Historial de documentos */}
      {documentos.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FolderOpen className="h-5 w-5 text-[#1F4E79]" />
              Historial de Documentos
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs text-gray-500 uppercase">
                    <th className="px-3 py-2">Documento</th>
                    <th className="px-3 py-2">Tipo</th>
                    <th className="px-3 py-2">Fecha</th>
                  </tr>
                </thead>
                <tbody>
                  {documentos.map((d) => (
                    <tr key={d.id} className="border-b hover:bg-gray-50">
                      <td className="px-3 py-2 font-medium">{d.nombre}</td>
                      <td className="px-3 py-2">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${TIPO_COLORS[d.tipo] || TIPO_COLORS.default}`}>
                          {TIPO_LABELS[d.tipo] || d.tipo}
                        </span>
                      </td>
                      <td className="px-3 py-2">{formatFecha(d.createdAt)}</td>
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
