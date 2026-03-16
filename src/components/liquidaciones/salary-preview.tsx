"use client";

import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DollarSign } from "lucide-react";
import {
  calcularLiquidacionOffline,
  type LiquidacionInput,
} from "@/lib/legal-engine/calculator-offline";
import { formatCLP } from "@/lib/utils/format";

interface SalaryPreviewProps {
  sueldoBase: number;
  gratificacion?: boolean;
  sistemaGratificacion?: "ART50" | "ART47";
  horasExtra?: number;
  horasSemanales?: number;
  bonos?: number;
  afp?: string;
  salud?: string;
  tasaSalud?: number;
  tipoContrato?: "INDEFINIDO" | "PLAZO_FIJO" | "OBRA_FAENA" | "PART_TIME";
  tasaMutual?: number;
}

// AFP commission rates for offline calculation
const AFP_COMISIONES: Record<string, number> = {
  UNO: 0.0046,
  Modelo: 0.0058,
  Cuprum: 0.0069,
  PlanVital: 0.0116,
  Capital: 0.0125,
  Habitat: 0.0127,
  ProVida: 0.0145,
};

export function SalaryPreview({
  sueldoBase,
  gratificacion = true,
  sistemaGratificacion = "ART50",
  horasExtra = 0,
  horasSemanales = 42,
  bonos = 0,
  afp = "Modelo",
  salud = "FONASA",
  tasaSalud = 0.07,
  tipoContrato = "INDEFINIDO",
  tasaMutual = 0.0095,
}: SalaryPreviewProps) {
  const resultado = useMemo(() => {
    if (!sueldoBase || sueldoBase <= 0) return null;

    const input: LiquidacionInput & {
      tasaComisionAfp?: number;
    } = {
      sueldoBase,
      gratificacion,
      sistemaGratificacion,
      horasExtra,
      horasSemanales,
      bonos,
      otrosHaberes: 0,
      afp,
      salud,
      tasaSalud,
      tipoContrato,
      tasaMutual,
      tasaComisionAfp: AFP_COMISIONES[afp] || 0.0058,
    };

    try {
      return calcularLiquidacionOffline(input);
    } catch {
      return null;
    }
  }, [
    sueldoBase,
    gratificacion,
    sistemaGratificacion,
    horasExtra,
    horasSemanales,
    bonos,
    afp,
    salud,
    tasaSalud,
    tipoContrato,
    tasaMutual,
  ]);

  if (!resultado) {
    return (
      <Card className="border-dashed">
        <CardContent className="flex items-center justify-center py-8 text-gray-400">
          <DollarSign className="mr-2 h-5 w-5" />
          Ingrese un sueldo base para ver la simulación
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base text-[#1F4E79]">
          <DollarSign className="h-5 w-5" />
          Simulación de Liquidación
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        {/* Haberes */}
        <div>
          <h4 className="mb-2 font-semibold text-green-700">Haberes</h4>
          <div className="space-y-1">
            <Row label="Sueldo base" value={resultado.sueldoBase} />
            {resultado.gratificacion > 0 && (
              <Row
                label={`Gratificación (${sistemaGratificacion === "ART50" ? "Art. 50" : "Art. 47"})`}
                value={resultado.gratificacion}
              />
            )}
            {resultado.horasExtra > 0 && (
              <Row label="Horas extra" value={resultado.horasExtra} />
            )}
            {resultado.bonos > 0 && (
              <Row label="Bonos" value={resultado.bonos} />
            )}
            <div className="mt-1 border-t pt-1">
              <Row
                label="Total Haberes"
                value={resultado.totalHaberes}
                bold
              />
            </div>
          </div>
        </div>

        {/* Descuentos */}
        <div>
          <h4 className="mb-2 font-semibold text-red-700">Descuentos</h4>
          <div className="space-y-1">
            <Row label={`AFP ${afp} (10%)`} value={resultado.afp} negative />
            <Row
              label={`Comisión AFP (${((AFP_COMISIONES[afp] || 0.0058) * 100).toFixed(2)}%)`}
              value={resultado.comisionAfp}
              negative
            />
            <Row
              label={`Salud ${salud} (${(tasaSalud * 100).toFixed(1)}%)`}
              value={resultado.salud}
              negative
            />
            {resultado.cesantiaTrab > 0 && (
              <Row
                label="Cesantía (0.6%)"
                value={resultado.cesantiaTrab}
                negative
              />
            )}
            {resultado.impuestoRenta > 0 && (
              <Row
                label="Impuesto renta"
                value={resultado.impuestoRenta}
                negative
              />
            )}
            <div className="mt-1 border-t pt-1">
              <Row
                label="Total Descuentos"
                value={resultado.totalDescuentos}
                negative
                bold
              />
            </div>
          </div>
        </div>

        {/* Líquido */}
        <div className="rounded-lg bg-[#1F4E79]/10 p-3">
          <div className="flex items-center justify-between">
            <span className="text-base font-bold text-[#1F4E79]">
              Sueldo Líquido
            </span>
            <span className="text-xl font-bold text-[#1F4E79]">
              {formatCLP(resultado.liquido)}
            </span>
          </div>
        </div>

        {/* Costo Empleador */}
        <div>
          <h4 className="mb-2 font-semibold text-gray-600">
            Costo Empleador Adicional
          </h4>
          <div className="space-y-1 text-xs text-gray-500">
            <Row label="SIS (1.54%)" value={resultado.sis} small />
            <Row
              label={`Cesantía emp. (${tipoContrato === "PLAZO_FIJO" || tipoContrato === "OBRA_FAENA" ? "3%" : "2.4%"})`}
              value={resultado.cesantiaEmp}
              small
            />
            <Row
              label={`Mutual (${(tasaMutual * 100).toFixed(2)}%)`}
              value={resultado.mutual}
              small
            />
            {resultado.aporteReforma > 0 && (
              <Row
                label="Aporte reforma (1%)"
                value={resultado.aporteReforma}
                small
              />
            )}
            <div className="mt-1 border-t pt-1">
              <Row
                label="Total costo empleador"
                value={resultado.totalCostoEmp}
                bold
                small
              />
            </div>
          </div>
        </div>

        {/* Costo Total */}
        <div className="rounded-lg border bg-gray-50 p-3">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-gray-600">
              Costo Total Empresa
            </span>
            <span className="font-bold">
              {formatCLP(resultado.totalHaberes + resultado.totalCostoEmp)}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function Row({
  label,
  value,
  negative = false,
  bold = false,
  small = false,
}: {
  label: string;
  value: number;
  negative?: boolean;
  bold?: boolean;
  small?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between ${bold ? "font-semibold" : ""} ${small ? "text-xs" : ""}`}
    >
      <span>{label}</span>
      <span className={negative ? "text-red-600" : ""}>
        {negative ? "- " : ""}
        {formatCLP(Math.abs(value))}
      </span>
    </div>
  );
}
