"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FileText,
  Loader2,
  Download,
} from "lucide-react";
import Link from "next/link";
import { SalaryPreview } from "@/components/liquidaciones/salary-preview";
import { TIPO_CONTRATO_OPTIONS, JORNADA_OPTIONS } from "@/lib/validations/contract";
import { formatCLP, formatDate } from "@/lib/utils/format";
import { formatearRut } from "@/lib/utils/rut";

interface Trabajador {
  id: string;
  rut: string;
  nombre: string;
  apellidoPaterno: string;
  apellidoMaterno: string | null;
  afp: string;
  salud: string;
  tasaSalud: number;
}

const STEPS = [
  "Trabajador y Tipo",
  "Remuneración",
  "Jornada",
  "Funciones y Lugar",
  "Revisión",
];

export default function NuevoContratoPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center py-24"><Loader2 className="h-8 w-8 animate-spin text-[#1F4E79]" /></div>}>
      <NuevoContratoContent />
    </Suspense>
  );
}

function NuevoContratoContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedId = searchParams.get("trabajadorId") || "";

  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [trabajadores, setTrabajadores] = useState<Trabajador[]>([]);
  const [createdContractId, setCreatedContractId] = useState("");

  const [form, setForm] = useState({
    trabajadorId: preselectedId,
    tipo: "INDEFINIDO" as string,
    fechaInicio: new Date().toISOString().split("T")[0],
    fechaTermino: "",
    sueldoBase: 539000,
    gratificacion: true,
    jornadaTipo: "COMPLETA",
    horasSemanales: 42,
    distribucionDias: 5,
    cargo: "",
    funciones: "",
    lugarTrabajo: "",
    clausulasExtra: "",
  });

  const fetchTrabajadores = useCallback(async () => {
    try {
      const res = await fetch("/api/trabajadores?limit=100");
      const json = await res.json();
      if (json.success) {
        setTrabajadores(
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          json.data.filter((t: any) => t.estado !== "DESVINCULADO")
        );
      }
    } catch (error) {
      console.error("Error fetching trabajadores:", error);
    }
  }, []);

  useEffect(() => {
    fetchTrabajadores();
  }, [fetchTrabajadores]);

  const selectedWorker = trabajadores.find((t) => t.id === form.trabajadorId);

  const updateForm = (field: string, value: string | number | boolean | null) => {
    if (value === null) return;
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const canGoNext = (): boolean => {
    switch (step) {
      case 0:
        return !!form.trabajadorId && !!form.tipo && !!form.fechaInicio;
      case 1:
        return form.sueldoBase > 0;
      case 2:
        return form.horasSemanales > 0 && form.distribucionDias > 0;
      case 3:
        return form.cargo.length > 0 && form.funciones.length >= 10 && form.lugarTrabajo.length > 0;
      case 4:
        return true;
      default:
        return false;
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setServerError("");
    try {
      const payload = {
        ...form,
        sueldoBase: Number(form.sueldoBase),
        horasSemanales: Number(form.horasSemanales),
        distribucionDias: Number(form.distribucionDias),
        fechaTermino: form.fechaTermino || undefined,
        clausulasExtra: form.clausulasExtra || undefined,
      };
      const res = await fetch("/api/contratos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!json.success) {
        setServerError(json.error || "Error al crear contrato");
        return;
      }
      setCreatedContractId(json.data.id);
      setStep(5);
    } catch {
      setServerError("Error de conexión. Intente nuevamente.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadPDF = async () => {
    if (!selectedWorker || !createdContractId) return;
    const { default: jsPDF } = await import("jspdf");
    const doc = new jsPDF();
    const tipoLabel = TIPO_CONTRATO_OPTIONS.find((t) => t.value === form.tipo)?.label || form.tipo;

    doc.setFontSize(16);
    doc.text("CONTRATO DE TRABAJO", 105, 20, { align: "center" });
    doc.setFontSize(10);
    doc.text(`Tipo: ${tipoLabel}`, 105, 28, { align: "center" });

    doc.setFontSize(11);
    let y = 45;
    const lineHeight = 7;
    const margin = 20;
    const maxWidth = 170;

    const addParagraph = (text: string) => {
      const lines = doc.splitTextToSize(text, maxWidth);
      for (const line of lines) {
        if (y > 270) { doc.addPage(); y = 20; }
        doc.text(line, margin, y);
        y += lineHeight;
      }
      y += 3;
    };

    addParagraph(
      `En ${form.lugarTrabajo}, a ${formatDate(new Date(form.fechaInicio))}, entre la empresa (en adelante "el Empleador") y ${selectedWorker.nombre} ${selectedWorker.apellidoPaterno} ${selectedWorker.apellidoMaterno || ""}, RUT ${formatearRut(selectedWorker.rut)}, (en adelante "el Trabajador"), se ha convenido el siguiente contrato de trabajo:`
    );
    addParagraph(`PRIMERO: El Trabajador se compromete a prestar servicios como ${form.cargo}, debiendo realizar las siguientes funciones: ${form.funciones}`);
    addParagraph(`SEGUNDO: El lugar de prestacion de servicios sera ${form.lugarTrabajo}.`);
    addParagraph(`TERCERO: La jornada de trabajo sera de ${form.horasSemanales} horas semanales, distribuidas en ${form.distribucionDias} dias de la semana.`);
    addParagraph(`CUARTO: El Empleador se compromete a remunerar al Trabajador con un sueldo base mensual de ${formatCLP(form.sueldoBase)}.${form.gratificacion ? " Se pagara gratificacion legal conforme al Articulo 50 del Codigo del Trabajo." : ""}`);

    if (form.tipo === "PLAZO_FIJO" && form.fechaTermino) {
      addParagraph(`QUINTO: El presente contrato tendra vigencia desde el ${formatDate(new Date(form.fechaInicio))} hasta el ${formatDate(new Date(form.fechaTermino))}.`);
    } else if (form.tipo === "INDEFINIDO") {
      addParagraph(`QUINTO: El presente contrato tendra duracion indefinida, a partir del ${formatDate(new Date(form.fechaInicio))}.`);
    }

    addParagraph(`SEXTO: El Trabajador cotizara en AFP ${selectedWorker.afp} y su sistema de salud sera ${selectedWorker.salud}.`);
    if (form.clausulasExtra) addParagraph(`SEPTIMO: ${form.clausulasExtra}`);

    y += 20;
    if (y > 250) { doc.addPage(); y = 40; }
    doc.line(30, y, 90, y);
    doc.line(120, y, 180, y);
    y += 6;
    doc.setFontSize(9);
    doc.text("Firma Empleador", 60, y, { align: "center" });
    doc.text("Firma Trabajador", 150, y, { align: "center" });

    doc.save(`contrato-${selectedWorker.apellidoPaterno.toLowerCase()}-${form.tipo.toLowerCase()}.pdf`);
  };

  // Success screen
  if (step === 5) {
    return (
      <div className="mx-auto max-w-2xl space-y-6 py-12 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
          <Check className="h-8 w-8 text-green-600" />
        </div>
        <h1 className="text-2xl font-bold text-[#1F4E79]">Contrato Creado Exitosamente</h1>
        <p className="text-gray-500">El contrato ha sido guardado como borrador. Recuerda escriturarlo dentro del plazo legal.</p>
        <div className="flex justify-center gap-3">
          <Button onClick={handleDownloadPDF} className="bg-[#1F4E79] hover:bg-[#1F4E79]/90">
            <Download className="mr-2 h-4 w-4" /> Descargar PDF
          </Button>
          <Button variant="outline" onClick={() => router.push("/contratos")}>
            Ver Contratos
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/contratos">
          <Button variant="ghost" size="icon"><ArrowLeft className="h-5 w-5" /></Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-[#1F4E79]">Nuevo Contrato</h1>
          <p className="text-gray-500">Paso {step + 1} de {STEPS.length}: {STEPS[step]}</p>
        </div>
      </div>

      {/* Progress bar */}
      <div className="flex gap-1">
        {STEPS.map((s, i) => (
          <div key={s} className={`h-2 flex-1 rounded-full transition-colors ${i <= step ? "bg-[#0F6E56]" : "bg-gray-200"}`} />
        ))}
      </div>

      {serverError && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{serverError}</div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className={step === 1 ? "lg:col-span-2" : "lg:col-span-3"}>
          {/* Step 0 */}
          {step === 0 && (
            <Card>
              <CardHeader><CardTitle className="text-base">Seleccionar Trabajador y Tipo de Contrato</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Trabajador *</Label>
                  <Select value={form.trabajadorId} onValueChange={(v) => updateForm("trabajadorId", v)}>
                    <SelectTrigger><SelectValue placeholder="Seleccionar trabajador" /></SelectTrigger>
                    <SelectContent>
                      {trabajadores.map((t) => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.nombre} {t.apellidoPaterno} {t.apellidoMaterno || ""} — {formatearRut(t.rut)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Tipo de Contrato *</Label>
                  <Select value={form.tipo} onValueChange={(v) => updateForm("tipo", v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {TIPO_CONTRATO_OPTIONS.map((t) => (
                        <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Fecha de Inicio *</Label>
                    <Input type="date" value={form.fechaInicio} onChange={(e) => updateForm("fechaInicio", e.target.value)} />
                  </div>
                  {(form.tipo === "PLAZO_FIJO" || form.tipo === "OBRA_FAENA") && (
                    <div className="space-y-2">
                      <Label>Fecha de Término {form.tipo === "PLAZO_FIJO" ? "*" : ""}</Label>
                      <Input type="date" value={form.fechaTermino} onChange={(e) => updateForm("fechaTermino", e.target.value)} />
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Step 1 */}
          {step === 1 && (
            <Card>
              <CardHeader><CardTitle className="text-base">Remuneración</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Sueldo Base Mensual (CLP) *</Label>
                  <Input type="number" value={form.sueldoBase} onChange={(e) => updateForm("sueldoBase", parseInt(e.target.value) || 0)} min={1} />
                  <p className="text-xs text-gray-400">Sueldo mínimo 2026: $539.000</p>
                </div>
                <div className="flex items-center gap-3">
                  <input type="checkbox" id="gratificacion" checked={form.gratificacion} onChange={(e) => updateForm("gratificacion", e.target.checked)} className="h-4 w-4 rounded border-gray-300" />
                  <Label htmlFor="gratificacion" className="cursor-pointer">Incluir gratificación legal (Art. 50)</Label>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Step 2 */}
          {step === 2 && (
            <Card>
              <CardHeader><CardTitle className="text-base">Jornada Laboral</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Tipo de Jornada</Label>
                  <Select value={form.jornadaTipo} onValueChange={(v) => updateForm("jornadaTipo", v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {JORNADA_OPTIONS.map((j) => (
                        <SelectItem key={j.value} value={j.value}>{j.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Horas Semanales</Label>
                    <Input type="number" value={form.horasSemanales} onChange={(e) => updateForm("horasSemanales", parseInt(e.target.value) || 42)} min={1} max={45} />
                    <p className="text-xs text-gray-400">Máximo legal: 42 hrs (desde abril 2026)</p>
                  </div>
                  <div className="space-y-2">
                    <Label>Distribución (días/semana)</Label>
                    <Input type="number" value={form.distribucionDias} onChange={(e) => updateForm("distribucionDias", parseInt(e.target.value) || 5)} min={1} max={6} />
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Step 3 */}
          {step === 3 && (
            <Card>
              <CardHeader><CardTitle className="text-base">Funciones y Lugar de Trabajo</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Cargo *</Label>
                  <Input value={form.cargo} onChange={(e) => updateForm("cargo", e.target.value)} placeholder="Ej: Analista de Proyectos" />
                </div>
                <div className="space-y-2">
                  <Label>Funciones del cargo *</Label>
                  <Textarea value={form.funciones} onChange={(e) => updateForm("funciones", e.target.value)} placeholder="Describa las funciones principales del cargo (mín. 10 caracteres)" rows={4} />
                  <p className="text-xs text-gray-400">{form.funciones.length}/10 caracteres mínimo</p>
                </div>
                <div className="space-y-2">
                  <Label>Lugar de Trabajo *</Label>
                  <Input value={form.lugarTrabajo} onChange={(e) => updateForm("lugarTrabajo", e.target.value)} placeholder="Ej: Oficina central, Santiago" />
                </div>
                <div className="space-y-2">
                  <Label>Cláusulas Adicionales (opcional)</Label>
                  <Textarea value={form.clausulasExtra} onChange={(e) => updateForm("clausulasExtra", e.target.value)} placeholder="Cláusulas adicionales..." rows={3} />
                </div>
              </CardContent>
            </Card>
          )}

          {/* Step 4 */}
          {step === 4 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <FileText className="h-5 w-5" /> Revisión del Contrato
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {selectedWorker && (
                  <div className="rounded-lg bg-gray-50 p-4">
                    <h4 className="mb-2 font-semibold">Trabajador</h4>
                    <p>{selectedWorker.nombre} {selectedWorker.apellidoPaterno} {selectedWorker.apellidoMaterno || ""}</p>
                    <p className="text-sm text-gray-500">RUT: {formatearRut(selectedWorker.rut)}</p>
                  </div>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                  <ReviewItem label="Tipo de Contrato" value={TIPO_CONTRATO_OPTIONS.find((t) => t.value === form.tipo)?.label || form.tipo} />
                  <ReviewItem label="Fecha de Inicio" value={formatDate(new Date(form.fechaInicio))} />
                  {form.fechaTermino && <ReviewItem label="Fecha de Término" value={formatDate(new Date(form.fechaTermino))} />}
                  <ReviewItem label="Sueldo Base" value={formatCLP(form.sueldoBase)} />
                  <ReviewItem label="Gratificación" value={form.gratificacion ? "Sí (Art. 50)" : "No"} />
                  <ReviewItem label="Jornada" value={`${form.horasSemanales} hrs/semana en ${form.distribucionDias} días`} />
                  <ReviewItem label="Cargo" value={form.cargo} />
                  <ReviewItem label="Lugar de Trabajo" value={form.lugarTrabajo} />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-gray-500">Funciones</p>
                  <p className="text-sm">{form.funciones}</p>
                </div>
                <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
                  <h4 className="mb-2 font-semibold text-blue-800">Checklist Art. 10 - Contenido del Contrato</h4>
                  <div className="space-y-1 text-sm">
                    <CheckItem label="Identificación de las partes" ok={!!selectedWorker} />
                    <CheckItem label="Lugar y fecha del contrato" ok={!!form.fechaInicio && !!form.lugarTrabajo} />
                    <CheckItem label="Naturaleza de los servicios" ok={form.funciones.length >= 10} />
                    <CheckItem label="Monto de la remuneración" ok={form.sueldoBase > 0} />
                    <CheckItem label="Duración y distribución de la jornada" ok={form.horasSemanales > 0} />
                    <CheckItem label="Plazo del contrato" ok={form.tipo === "INDEFINIDO" || !!form.fechaTermino} />
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {step === 1 && selectedWorker && (
          <div>
            <SalaryPreview
              sueldoBase={form.sueldoBase}
              gratificacion={form.gratificacion}
              horasSemanales={form.horasSemanales}
              afp={selectedWorker.afp}
              salud={selectedWorker.salud}
              tasaSalud={Number(selectedWorker.tasaSalud)}
              tipoContrato={form.tipo as "INDEFINIDO" | "PLAZO_FIJO" | "OBRA_FAENA" | "PART_TIME"}
            />
          </div>
        )}
      </div>

      <div className="flex justify-between">
        <Button variant="outline" onClick={() => (step === 0 ? router.push("/contratos") : setStep(step - 1))}>
          <ArrowLeft className="mr-2 h-4 w-4" /> {step === 0 ? "Cancelar" : "Anterior"}
        </Button>
        {step < 4 ? (
          <Button onClick={() => setStep(step + 1)} disabled={!canGoNext()} className="bg-[#0F6E56] hover:bg-[#0F6E56]/90">
            Siguiente <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        ) : (
          <Button onClick={handleSubmit} disabled={submitting} className="bg-[#1F4E79] hover:bg-[#1F4E79]/90">
            {submitting ? (<><Loader2 className="mr-2 h-4 w-4 animate-spin" />Creando...</>) : (<><Check className="mr-2 h-4 w-4" />Crear Contrato</>)}
          </Button>
        )}
      </div>
    </div>
  );
}

function ReviewItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-sm text-gray-500">{label}</p>
      <p className="font-medium">{value}</p>
    </div>
  );
}

function CheckItem({ label, ok }: { label: string; ok: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <div className={`flex h-5 w-5 items-center justify-center rounded-full ${ok ? "bg-green-500" : "bg-gray-300"}`}>
        {ok && <Check className="h-3 w-3 text-white" />}
      </div>
      <span className={ok ? "text-green-800" : "text-gray-500"}>{label}</span>
    </div>
  );
}
