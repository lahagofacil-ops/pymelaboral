"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowLeft, Calculator, Loader2, Save } from "lucide-react";
import { formatPeriodo, periodoActual } from "@/lib/utils/format";
import { CLPInput } from "@/components/ui/clp-input";

interface Trabajador {
  id: string;
  nombre: string;
  apellidoPaterno: string;
  rut: string;
}

export default function NuevaLiquidacionPage() {
  const router = useRouter();
  const [trabajadores, setTrabajadores] = useState<Trabajador[]>([]);
  const [trabajadorId, setTrabajadorId] = useState("");
  const [periodo, setPeriodo] = useState(periodoActual());
  const [bonos, setBonos] = useState(0);
  const [otrosHaberes, setOtrosHaberes] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchTrabajadores = async () => {
      try {
        const res = await fetch("/api/trabajadores?estado=ACTIVO");
        const json = await res.json();
        if (json.success) setTrabajadores(json.data);
      } catch {
        console.error("Error loading trabajadores");
      }
    };
    fetchTrabajadores();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trabajadorId) {
      setError("Selecciona un trabajador");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/liquidaciones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trabajadorId, periodo, bonos, otrosHaberes }),
      });
      const json = await res.json();
      if (json.success) {
        router.push(`/liquidaciones/${json.data.id}`);
      } else {
        setError(json.error || "Error al crear liquidación");
      }
    } catch {
      setError("Error de conexión");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/liquidaciones">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-[#1F4E79]">Nueva Liquidación</h1>
          <p className="text-gray-500">Calcula una liquidación individual</p>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <Card className="mx-auto max-w-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Calculator className="h-5 w-5 text-[#1F4E79]" />
            Datos de la liquidación
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Trabajador *</Label>
              <Select
                onValueChange={(v: string | null) => {
                  if (v !== null) setTrabajadorId(v);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar trabajador" />
                </SelectTrigger>
                <SelectContent>
                  {trabajadores.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.nombre} {t.apellidoPaterno} — {t.rut}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Período *</Label>
              <Select
                value={periodo}
                onValueChange={(v: string | null) => {
                  if (v !== null) setPeriodo(v);
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[-2, -1, 0, 1].map((offset) => {
                    const now = new Date();
                    now.setMonth(now.getMonth() + offset);
                    const val = `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, "0")}`;
                    return (
                      <SelectItem key={val} value={val}>
                        {formatPeriodo(val)}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Bonos adicionales</Label>
              <CLPInput value={bonos} onChange={setBonos} placeholder="$0" />
            </div>

            <div className="space-y-2">
              <Label>Otros haberes</Label>
              <CLPInput
                value={otrosHaberes}
                onChange={setOtrosHaberes}
                placeholder="$0"
              />
            </div>

            <Button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#0F6E56] hover:bg-[#0F6E56]/90"
            >
              {submitting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              Generar Liquidación
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
