"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Download, Loader2, BookOpen } from "lucide-react";
import { formatCLP, formatPeriodo, periodoActual } from "@/lib/utils/format";
import { formatRut } from "@/lib/utils/format";

interface LibroRow {
  id: string;
  rut: string;
  nombre: string;
  sueldoBase: number;
  gratificacion: number;
  horasExtra: number;
  totalHaberes: number;
  afp: number;
  comisionAfp: number;
  salud: number;
  cesantiaTrab: number;
  impuestoRenta: number;
  totalDescuentos: number;
  liquido: number;
}

interface Totales {
  sueldoBase: number;
  gratificacion: number;
  horasExtra: number;
  totalHaberes: number;
  afp: number;
  comisionAfp: number;
  salud: number;
  cesantiaTrab: number;
  impuestoRenta: number;
  totalDescuentos: number;
  liquido: number;
}

export default function LibroPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-24">
          <Loader2 className="h-8 w-8 animate-spin text-[#1F4E79]" />
        </div>
      }
    >
      <LibroContent />
    </Suspense>
  );
}

function LibroContent() {
  const searchParams = useSearchParams();
  const periodo = searchParams.get("periodo") || periodoActual();
  const [rows, setRows] = useState<LibroRow[]>([]);
  const [totales, setTotales] = useState<Totales | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLibro = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/liquidaciones/libro?periodo=${periodo}`);
        const json = await res.json();
        if (json.success) {
          setRows(json.data.liquidaciones);
          setTotales(json.data.totales);
        }
      } catch {
        console.error("Error fetching libro");
      } finally {
        setLoading(false);
      }
    };
    fetchLibro();
  }, [periodo]);

  const handleExportCSV = () => {
    window.open(
      `/api/liquidaciones/libro?periodo=${periodo}&formato=csv`,
      "_blank"
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/liquidaciones">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-[#1F4E79]">
            Libro de Remuneraciones
          </h1>
          <p className="text-gray-500">{formatPeriodo(periodo)}</p>
        </div>
        <Button variant="outline" onClick={handleExportCSV}>
          <Download className="mr-2 h-4 w-4" /> Exportar CSV
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 className="h-8 w-8 animate-spin text-[#1F4E79]" />
        </div>
      ) : rows.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-gray-500">
            No hay liquidaciones para este período
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BookOpen className="h-5 w-5 text-[#1F4E79]" />
              {rows.length} trabajadores — {formatPeriodo(periodo)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b text-left text-gray-500">
                    <th className="pb-2 pr-3 sticky left-0 bg-white">RUT</th>
                    <th className="pb-2 pr-3 sticky left-[80px] bg-white">Nombre</th>
                    <th className="pb-2 pr-2 text-right">S. Base</th>
                    <th className="pb-2 pr-2 text-right">Gratif.</th>
                    <th className="pb-2 pr-2 text-right">Hrs Extra</th>
                    <th className="pb-2 pr-2 text-right font-semibold">Total Hab.</th>
                    <th className="pb-2 pr-2 text-right">AFP</th>
                    <th className="pb-2 pr-2 text-right">Com. AFP</th>
                    <th className="pb-2 pr-2 text-right">Salud</th>
                    <th className="pb-2 pr-2 text-right">Cesantía</th>
                    <th className="pb-2 pr-2 text-right">Impuesto</th>
                    <th className="pb-2 pr-2 text-right font-semibold">Total Desc.</th>
                    <th className="pb-2 text-right font-semibold">Líquido</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id} className="border-b hover:bg-gray-50">
                      <td className="py-2 pr-3 sticky left-0 bg-white font-mono text-[11px]">
                        {formatRut(r.rut)}
                      </td>
                      <td className="py-2 pr-3 sticky left-[80px] bg-white whitespace-nowrap">
                        {r.nombre}
                      </td>
                      <td className="py-2 pr-2 text-right">{formatCLP(r.sueldoBase)}</td>
                      <td className="py-2 pr-2 text-right">{formatCLP(r.gratificacion)}</td>
                      <td className="py-2 pr-2 text-right">{formatCLP(r.horasExtra)}</td>
                      <td className="py-2 pr-2 text-right font-semibold">
                        {formatCLP(r.totalHaberes)}
                      </td>
                      <td className="py-2 pr-2 text-right text-red-600">
                        {formatCLP(r.afp)}
                      </td>
                      <td className="py-2 pr-2 text-right text-red-600">
                        {formatCLP(r.comisionAfp)}
                      </td>
                      <td className="py-2 pr-2 text-right text-red-600">
                        {formatCLP(r.salud)}
                      </td>
                      <td className="py-2 pr-2 text-right text-red-600">
                        {formatCLP(r.cesantiaTrab)}
                      </td>
                      <td className="py-2 pr-2 text-right text-red-600">
                        {formatCLP(r.impuestoRenta)}
                      </td>
                      <td className="py-2 pr-2 text-right font-semibold text-red-600">
                        {formatCLP(r.totalDescuentos)}
                      </td>
                      <td className="py-2 text-right font-bold">
                        {formatCLP(r.liquido)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                {totales && (
                  <tfoot>
                    <tr className="border-t-2 bg-gray-50 font-bold">
                      <td className="py-2 pr-3 sticky left-0 bg-gray-50"></td>
                      <td className="py-2 pr-3 sticky left-[80px] bg-gray-50">
                        TOTALES
                      </td>
                      <td className="py-2 pr-2 text-right">{formatCLP(totales.sueldoBase)}</td>
                      <td className="py-2 pr-2 text-right">{formatCLP(totales.gratificacion)}</td>
                      <td className="py-2 pr-2 text-right">{formatCLP(totales.horasExtra)}</td>
                      <td className="py-2 pr-2 text-right">{formatCLP(totales.totalHaberes)}</td>
                      <td className="py-2 pr-2 text-right text-red-600">
                        {formatCLP(totales.afp)}
                      </td>
                      <td className="py-2 pr-2 text-right text-red-600">
                        {formatCLP(totales.comisionAfp)}
                      </td>
                      <td className="py-2 pr-2 text-right text-red-600">
                        {formatCLP(totales.salud)}
                      </td>
                      <td className="py-2 pr-2 text-right text-red-600">
                        {formatCLP(totales.cesantiaTrab)}
                      </td>
                      <td className="py-2 pr-2 text-right text-red-600">
                        {formatCLP(totales.impuestoRenta)}
                      </td>
                      <td className="py-2 pr-2 text-right text-red-600">
                        {formatCLP(totales.totalDescuentos)}
                      </td>
                      <td className="py-2 text-right">{formatCLP(totales.liquido)}</td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
