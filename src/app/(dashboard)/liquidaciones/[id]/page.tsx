"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  ArrowLeft,
  Download,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { formatCLP, formatPeriodo, formatPorcentaje } from "@/lib/utils/format";
import { formatRut } from "@/lib/utils/format";
import { generarPDFLiquidacion } from "@/lib/pdf/payroll-pdf";

interface LiquidacionDetail {
  id: string;
  periodo: string;
  sueldoBase: string;
  gratificacion: string;
  horasExtra: string;
  bonos: string;
  otrosHaberes: string;
  totalHaberes: string;
  afp: string;
  comisionAfp: string;
  salud: string;
  cesantiaTrab: string;
  impuestoRenta: string;
  otrosDescuentos: string;
  totalDescuentos: string;
  liquido: string;
  sis: string;
  cesantiaEmp: string;
  mutual: string;
  aporteReforma: string;
  totalCostoEmp: string;
  estado: string;
  detalleCalculo: {
    tasaAfp?: number;
    tasaComision?: number;
    tasaSalud?: number;
    tasaCesantiaTrab?: number;
    tasaCesantiaEmp?: number;
    tasaSis?: number;
    tasaMutual?: number;
    tasaReforma?: number;
  } | null;
  trabajador: {
    id: string;
    rut: string;
    nombre: string;
    apellidoPaterno: string;
    apellidoMaterno: string | null;
    afp: string;
    salud: string;
    tasaSalud: string;
  };
  empresa: {
    razonSocial: string;
    rut: string;
    direccion: string | null;
    comuna: string | null;
  };
}

export default function LiquidacionDetallePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [data, setData] = useState<LiquidacionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [approving, setApproving] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch(`/api/liquidaciones/${id}`);
        const json = await res.json();
        if (json.success) setData(json.data);
      } catch {
        console.error("Error fetching liquidacion");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  const handleDescargarPDF = () => {
    if (!data) return;
    const nombre = `${data.trabajador.nombre} ${data.trabajador.apellidoPaterno}`;
    const doc = generarPDFLiquidacion({
      empresa: data.empresa,
      trabajador: { ...data.trabajador, apellidoMaterno: data.trabajador.apellidoMaterno },
      periodo: data.periodo,
      sueldoBase: Number(data.sueldoBase),
      gratificacion: Number(data.gratificacion),
      horasExtra: Number(data.horasExtra),
      bonos: Number(data.bonos),
      otrosHaberes: Number(data.otrosHaberes),
      totalHaberes: Number(data.totalHaberes),
      afp: Number(data.afp),
      comisionAfp: Number(data.comisionAfp),
      salud: Number(data.salud),
      cesantiaTrab: Number(data.cesantiaTrab),
      impuestoRenta: Number(data.impuestoRenta),
      otrosDescuentos: Number(data.otrosDescuentos),
      totalDescuentos: Number(data.totalDescuentos),
      liquido: Number(data.liquido),
      sis: Number(data.sis),
      cesantiaEmp: Number(data.cesantiaEmp),
      mutual: Number(data.mutual),
      aporteReforma: Number(data.aporteReforma),
      totalCostoEmp: Number(data.totalCostoEmp),
      detalleCalculo: data.detalleCalculo || undefined,
    });
    doc.save(`liquidacion_${nombre.replace(/\s/g, "_")}_${data.periodo}.pdf`);
  };

  const handleAprobar = async () => {
    if (!data) return;
    setApproving(true);
    try {
      const res = await fetch(`/api/liquidaciones/${data.id}/aprobar`, {
        method: "PUT",
      });
      const json = await res.json();
      if (json.success) {
        setData({ ...data, estado: "APROBADA" });
      }
    } catch {
      console.error("Error approving");
    } finally {
      setApproving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-[#1F4E79]" />
      </div>
    );
  }

  if (!data) {
    return <div className="py-12 text-center text-gray-500">Liquidación no encontrada</div>;
  }

  const det = data.detalleCalculo || {};
  const nombreCompleto = `${data.trabajador.nombre} ${data.trabajador.apellidoPaterno} ${data.trabajador.apellidoMaterno || ""}`.trim();

  const Row = ({
    label,
    value,
    rate,
    negative = false,
    bold = false,
  }: {
    label: string;
    value: number;
    rate?: number;
    negative?: boolean;
    bold?: boolean;
  }) => (
    <div
      className={`flex items-center justify-between py-1.5 ${
        bold ? "font-semibold" : ""
      }`}
    >
      <div className="flex items-center gap-2">
        <span>{label}</span>
        {rate !== undefined && rate > 0 && (
          <span className="text-xs text-gray-400">
            ({formatPorcentaje(rate)})
          </span>
        )}
      </div>
      <span className={negative ? "text-red-600" : ""}>
        {negative ? "-" : ""}
        {formatCLP(Math.abs(value))}
      </span>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/liquidaciones">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-[#1F4E79]">
            Liquidación de Sueldo
          </h1>
          <p className="text-gray-500">
            {nombreCompleto} — {formatPeriodo(data.periodo)}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleDescargarPDF}>
            <Download className="mr-2 h-4 w-4" /> Descargar PDF
          </Button>
          {data.estado === "BORRADOR" && (
            <Button
              onClick={handleAprobar}
              disabled={approving}
              className="bg-[#0F6E56] hover:bg-[#0F6E56]/90"
            >
              {approving ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="mr-2 h-4 w-4" />
              )}
              Aprobar
            </Button>
          )}
        </div>
      </div>

      {/* Liquidation card */}
      <Card className="mx-auto max-w-2xl">
        <CardContent className="p-6">
          {/* Header info */}
          <div className="mb-6 rounded-lg bg-[#1F4E79] p-4 text-center text-white">
            <h2 className="text-lg font-bold">LIQUIDACIÓN DE SUELDO</h2>
          </div>

          <div className="mb-4 grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="font-semibold">Empresa:</span>{" "}
              {data.empresa.razonSocial}
            </div>
            <div>
              <span className="font-semibold">Período:</span>{" "}
              {formatPeriodo(data.periodo)}
            </div>
            <div>
              <span className="font-semibold">Trabajador:</span>{" "}
              {nombreCompleto}
            </div>
            <div>
              <span className="font-semibold">RUT:</span>{" "}
              {formatRut(data.trabajador.rut)}
            </div>
          </div>

          <div className="mb-1 border-t" />

          {/* HABERES */}
          <div className="mb-4">
            <div className="mb-2 rounded bg-gray-100 px-3 py-1.5 text-sm font-semibold text-[#1F4E79]">
              HABERES
            </div>
            <div className="px-3 text-sm">
              <Row label="Sueldo base" value={Number(data.sueldoBase)} />
              {Number(data.gratificacion) > 0 && (
                <Row
                  label="Gratificación legal (Art.50)"
                  value={Number(data.gratificacion)}
                />
              )}
              {Number(data.horasExtra) > 0 && (
                <Row label="Horas extraordinarias" value={Number(data.horasExtra)} />
              )}
              {Number(data.bonos) > 0 && (
                <Row label="Bonos" value={Number(data.bonos)} />
              )}
              {Number(data.otrosHaberes) > 0 && (
                <Row label="Otros haberes" value={Number(data.otrosHaberes)} />
              )}
              <div className="my-1 border-t border-[#1F4E79]" />
              <Row label="TOTAL HABERES" value={Number(data.totalHaberes)} bold />
            </div>
          </div>

          {/* DESCUENTOS */}
          <div className="mb-4">
            <div className="mb-2 rounded bg-gray-100 px-3 py-1.5 text-sm font-semibold text-[#1F4E79]">
              DESCUENTOS
            </div>
            <div className="px-3 text-sm">
              <Row
                label={`AFP ${data.trabajador.afp}`}
                value={Number(data.afp)}
                rate={det.tasaAfp}
                negative
              />
              <Row
                label="Comisión AFP"
                value={Number(data.comisionAfp)}
                rate={det.tasaComision}
                negative
              />
              <Row
                label={`Salud ${data.trabajador.salud}`}
                value={Number(data.salud)}
                rate={det.tasaSalud}
                negative
              />
              {Number(data.cesantiaTrab) > 0 && (
                <Row
                  label="Seguro Cesantía"
                  value={Number(data.cesantiaTrab)}
                  rate={det.tasaCesantiaTrab}
                  negative
                />
              )}
              <Row
                label="Impuesto Único 2da Cat."
                value={Number(data.impuestoRenta)}
                negative
              />
              <div className="my-1 border-t border-[#1F4E79]" />
              <Row
                label="TOTAL DESCUENTOS"
                value={Number(data.totalDescuentos)}
                negative
                bold
              />
            </div>
          </div>

          {/* LÍQUIDO */}
          <div className="mb-6 rounded-lg bg-[#0F6E56] px-4 py-3 text-white">
            <div className="flex items-center justify-between text-lg font-bold">
              <span>SUELDO LÍQUIDO</span>
              <span>{formatCLP(Number(data.liquido))}</span>
            </div>
          </div>

          {/* APORTE EMPLEADOR */}
          <div className="mb-4">
            <div className="mb-2 rounded bg-gray-100 px-3 py-1.5 text-sm font-semibold text-[#1F4E79]">
              APORTE EMPLEADOR (no descuenta del sueldo)
            </div>
            <div className="px-3 text-sm">
              <Row
                label="Seguro Invalidez (SIS)"
                value={Number(data.sis)}
                rate={det.tasaSis}
              />
              <Row
                label="Seguro Cesantía Empleador"
                value={Number(data.cesantiaEmp)}
                rate={det.tasaCesantiaEmp}
              />
              <Row
                label="Mutual"
                value={Number(data.mutual)}
                rate={det.tasaMutual}
              />
              {Number(data.aporteReforma) > 0 && (
                <Row
                  label="Aporte Reforma Pensiones"
                  value={Number(data.aporteReforma)}
                  rate={det.tasaReforma}
                />
              )}
              <div className="my-1 border-t border-[#1F4E79]" />
              <Row
                label="TOTAL APORTE EMPLEADOR"
                value={Number(data.totalCostoEmp)}
                bold
              />
            </div>
          </div>

          {/* COSTO TOTAL */}
          <div className="rounded-lg bg-[#1F4E79] px-4 py-3 text-white">
            <div className="flex items-center justify-between text-base font-bold">
              <span>COSTO TOTAL EMPRESA</span>
              <span>
                {formatCLP(Number(data.totalHaberes) + Number(data.totalCostoEmp))}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
