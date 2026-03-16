"use client";

import { useState, use } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ShieldAlert, Loader2, CheckCircle } from "lucide-react";

export default function DenunciaPublicaPage(props: {
  params: Promise<{ empresaId: string }>;
}) {
  const { empresaId } = use(props.params);

  const [enviada, setEnviada] = useState(false);
  const [numero, setNumero] = useState("");
  const [enviando, setEnviando] = useState(false);

  const [tipo, setTipo] = useState<"SEXUAL" | "LABORAL" | "VIOLENCIA">("LABORAL");
  const [descripcion, setDescripcion] = useState("");
  const [anonima, setAnonima] = useState(true);
  const [nombre, setNombre] = useState("");
  const [rut, setRut] = useState("");
  const [email, setEmail] = useState("");

  const enviar = async () => {
    if (!descripcion.trim()) {
      alert("Debes describir los hechos");
      return;
    }
    setEnviando(true);
    try {
      const res = await fetch("/api/karin/denuncias", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          empresaId,
          tipoAcoso: tipo,
          descripcion,
          anonima,
          nombre: anonima ? undefined : nombre,
          rut: anonima ? undefined : rut,
          email: anonima ? undefined : email,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setEnviada(true);
        setNumero(json.data.numero);
      } else {
        alert(json.error || "Error al enviar");
      }
    } catch {
      alert("Error de conexión");
    } finally {
      setEnviando(false);
    }
  };

  if (enviada) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-lg">
          <CardContent className="pt-8 pb-8">
            <div className="text-center space-y-4">
              <CheckCircle className="h-16 w-16 text-green-500 mx-auto" />
              <h2 className="text-xl font-bold text-green-700">
                Tu denuncia ha sido recibida
              </h2>
              <div className="text-sm text-gray-600 space-y-2">
                <p>
                  Número de seguimiento: <strong>{numero}</strong>
                </p>
                <p>Fecha: {new Date().toLocaleDateString("es-CL")}</p>
              </div>
              <div className="mt-4 rounded-lg bg-blue-50 p-4 text-sm text-blue-700 text-left">
                <p className="font-medium">La empresa tiene la obligación de:</p>
                <ul className="mt-2 list-disc list-inside space-y-1">
                  <li>Tomar medidas de resguardo inmediatas</li>
                  <li>Investigar los hechos en un plazo de 30 días</li>
                  <li>Informarte del resultado</li>
                </ul>
              </div>
              <p className="text-xs text-gray-500 mt-4">
                Si necesitas atención psicológica, tu empleador debe derivarte a
                la mutualidad de la empresa. Si no recibes respuesta, puedes
                acudir a la Inspección del Trabajo.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-lg">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-[#1F4E79]">
            <ShieldAlert className="h-6 w-6 text-white" />
          </div>
          <CardTitle className="text-lg text-[#1F4E79]">
            Canal de Denuncia Confidencial
          </CardTitle>
          <p className="text-sm text-gray-500 mt-1">
            Este canal está habilitado en cumplimiento de la Ley 21.643 (Ley
            Karin). Tu denuncia será tratada con total confidencialidad.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Tipo */}
          <div>
            <label className="text-sm font-medium">Tipo de denuncia</label>
            <div className="mt-2 space-y-2">
              {[
                { value: "SEXUAL" as const, label: "Acoso sexual" },
                { value: "LABORAL" as const, label: "Acoso laboral" },
                { value: "VIOLENCIA" as const, label: "Violencia en el trabajo" },
              ].map((opt) => (
                <label
                  key={opt.value}
                  className="flex items-center gap-2 cursor-pointer"
                >
                  <input
                    type="radio"
                    name="tipo"
                    checked={tipo === opt.value}
                    onChange={() => setTipo(opt.value)}
                    className="h-4 w-4"
                  />
                  <span className="text-sm">{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Descripción */}
          <div>
            <label className="text-sm font-medium">
              Descripción de los hechos
            </label>
            <textarea
              className="mt-1 w-full rounded-md border p-3 text-sm"
              rows={5}
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Describe los hechos de la forma más detallada posible..."
            />
          </div>

          {/* Anónima */}
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={anonima}
              onChange={(e) => setAnonima(e.target.checked)}
              className="h-4 w-4"
            />
            <span className="text-sm">
              Deseo realizar esta denuncia de forma anónima
            </span>
          </label>

          {/* Datos personales (si no es anónima) */}
          {!anonima && (
            <div className="space-y-3 rounded-lg border p-3">
              <div>
                <label className="text-sm font-medium">Nombre</label>
                <input
                  type="text"
                  className="mt-1 w-full rounded-md border p-2 text-sm"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                />
              </div>
              <div>
                <label className="text-sm font-medium">RUT</label>
                <input
                  type="text"
                  className="mt-1 w-full rounded-md border p-2 text-sm"
                  value={rut}
                  onChange={(e) => setRut(e.target.value)}
                  placeholder="12.345.678-9"
                />
              </div>
              <div>
                <label className="text-sm font-medium">Email de contacto</label>
                <input
                  type="email"
                  className="mt-1 w-full rounded-md border p-2 text-sm"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>
          )}

          <Button
            className="w-full bg-[#1F4E79]"
            onClick={enviar}
            disabled={enviando || !descripcion.trim()}
          >
            {enviando ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <ShieldAlert className="mr-2 h-4 w-4" />
            )}
            Enviar Denuncia
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
