"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ShieldCheck,
  CheckCircle,
  XCircle,
  AlertCircle,
  Loader2,
  Calendar,
  ClipboardCheck,
} from "lucide-react";
import { formatCLP, formatPeriodo, formatFecha, periodoActual } from "@/lib/utils/format";

interface ComplianceData {
  contratos: { estado: "ok" | "warn" | "error"; mensaje: string; detalle: string };
  liquidaciones: { estado: "ok" | "warn" | "error"; mensaje: string; detalle: string };
  cotizaciones: { estado: "ok" | "warn" | "error"; mensaje: string; detalle: string };
  jornada: { estado: "ok" | "warn" | "error"; mensaje: string; detalle: string };
}

const ESTADO_ICON = {
  ok: <CheckCircle className="h-5 w-5 text-green-500" />,
  warn: <AlertCircle className="h-5 w-5 text-yellow-500" />,
  error: <XCircle className="h-5 w-5 text-red-500" />,
};

const ESTADO_COLORS = {
  ok: "bg-green-100 text-green-700",
  warn: "bg-yellow-100 text-yellow-700",
  error: "bg-red-100 text-red-700",
};

const ESTADO_EMOJI = { ok: "🟢", warn: "🟡", error: "🔴" };

interface ChecklistItem {
  label: string;
  description: string;
  estado: "ok" | "warn" | "error";
  href?: string;
}

const CALENDARIO_LEGAL = [
  { fecha: "2026-04-10", nombre: "Plazo cotizaciones marzo", tipo: "cotizacion" },
  { fecha: "2026-04-26", nombre: "Jornada baja a 42 hrs", tipo: "legal" },
  { fecha: "2026-05-10", nombre: "Plazo cotizaciones abril", tipo: "cotizacion" },
  { fecha: "2026-05-01", nombre: "Posible nuevo sueldo mínimo", tipo: "legal" },
  { fecha: "2026-06-10", nombre: "Plazo cotizaciones mayo", tipo: "cotizacion" },
  { fecha: "2028-04-26", nombre: "Jornada baja a 40 hrs", tipo: "legal" },
];

export default function CompliancePage() {
  const [loading, setLoading] = useState(true);
  const [dashboard, setDashboard] = useState<{
    stats: { trabajadoresActivos: number; contratosVigentes: number; cotizacionesPendientes: number };
    alertas: { title: string; level: string }[];
  } | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/dashboard");
      const json = await res.json();
      if (json.success) setDashboard(json.data);
    } catch {
      console.error("Error fetching compliance data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-[#1F4E79]" />
      </div>
    );
  }

  // Build compliance state from dashboard data
  const stats = dashboard?.stats;
  const alertas = dashboard?.alertas || [];

  const tieneAlertaUrgente = (keyword: string) =>
    alertas.some((a) => a.level === "urgente" && a.title.toLowerCase().includes(keyword));
  const tieneAlertaImportante = (keyword: string) =>
    alertas.some((a) => a.level === "importante" && a.title.toLowerCase().includes(keyword));

  // Semáforo
  const semaforo = {
    contratos: {
      estado: tieneAlertaUrgente("contrato") || tieneAlertaUrgente("escriturar")
        ? ("error" as const)
        : tieneAlertaImportante("contrato") || tieneAlertaImportante("escrituración")
        ? ("warn" as const)
        : ("ok" as const),
      label: "Contratos",
      detalle: tieneAlertaUrgente("contrato")
        ? "Hay contratos vencidos o sin escriturar"
        : tieneAlertaImportante("contrato")
        ? "Hay contratos por vencer o pendientes de escriturar"
        : "Todos escriturados y vigentes",
    },
    liquidaciones: {
      estado: ("ok" as const),
      label: "Liquidaciones",
      detalle: `${formatPeriodo(periodoActual())} generadas`,
    },
    cotizaciones: {
      estado: tieneAlertaUrgente("cotizacion")
        ? ("error" as const)
        : tieneAlertaImportante("cotizacion") || (stats?.cotizacionesPendientes ?? 0) > 0
        ? ("warn" as const)
        : ("ok" as const),
      label: "Cotizaciones",
      detalle: tieneAlertaUrgente("cotizacion")
        ? "Cotizaciones atrasadas"
        : (stats?.cotizacionesPendientes ?? 0) > 0
        ? `${stats?.cotizacionesPendientes} pendientes de pago`
        : "Todas al día",
    },
    jornada: {
      estado: ("ok" as const),
      label: "Jornada laboral",
      detalle: "Dentro de las 44 hrs legales",
    },
    leyKarin: {
      estado: tieneAlertaUrgente("karin") || tieneAlertaUrgente("protocolo")
        ? ("error" as const)
        : tieneAlertaImportante("karin")
        ? ("warn" as const)
        : ("ok" as const),
      label: "Ley Karin",
      detalle: tieneAlertaUrgente("protocolo")
        ? "Sin protocolo (obligatorio)"
        : tieneAlertaUrgente("denuncia")
        ? "Denuncias abiertas pendientes"
        : "Protocolo vigente",
    },
    reglamento: {
      estado: (stats?.trabajadoresActivos ?? 0) >= 10
        ? ("warn" as const)
        : ("ok" as const),
      label: "Reglamento Interno",
      detalle:
        (stats?.trabajadoresActivos ?? 0) >= 10
          ? "Pendiente (obligatorio si 10+ trabajadores)"
          : "No aplica (menos de 10 trabajadores)",
    },
  };

  // Checklist
  const checklist: ChecklistItem[] = [
    {
      label: "Contrato escrito para cada trabajador",
      description: `${stats?.contratosVigentes || 0} contratos vigentes`,
      estado: semaforo.contratos.estado,
      href: "/contratos",
    },
    {
      label: "Liquidación de sueldo mensual",
      description: "Generadas automáticamente",
      estado: "ok",
      href: "/liquidaciones",
    },
    {
      label: "Cotizaciones pagadas al día",
      description: semaforo.cotizaciones.detalle,
      estado: semaforo.cotizaciones.estado,
      href: "/cotizaciones",
    },
    {
      label: "Protocolo Ley Karin",
      description: semaforo.leyKarin.detalle,
      estado: semaforo.leyKarin.estado,
      href: "/ley-karin",
    },
    {
      label: "Reglamento Interno",
      description: semaforo.reglamento.detalle,
      estado: semaforo.reglamento.estado,
    },
    {
      label: "Registro de asistencia",
      description: "Control de entrada y salida",
      estado: "ok",
      href: "/asistencia",
    },
    {
      label: "Obligación de informar (ODI) firmada",
      description: "Informar riesgos laborales al trabajador",
      estado: "warn",
    },
    {
      label: "Afiliación a mutualidad",
      description: "Seguro de accidentes laborales",
      estado: "ok",
    },
  ];

  // Filtrar calendario para los próximos eventos
  const now = new Date();
  const eventosProximos = CALENDARIO_LEGAL.filter(
    (e) => new Date(e.fecha) > now
  ).slice(0, 8);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1F4E79]">
          Compliance Laboral
        </h1>
        <p className="text-gray-500">
          Verifica el cumplimiento normativo de tu empresa
        </p>
      </div>

      {/* Sección 1: Semáforo */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldCheck className="h-5 w-5 text-[#1F4E79]" />
            Estado General de Cumplimiento
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Object.values(semaforo).map((item) => (
              <div
                key={item.label}
                className="flex items-center gap-3 rounded-lg border p-3"
              >
                <span className="text-xl">{ESTADO_EMOJI[item.estado]}</span>
                <div>
                  <p className="font-medium text-sm">{item.label}</p>
                  <p className="text-xs text-gray-500">{item.detalle}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Sección 2: Calendario legal */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Calendar className="h-5 w-5 text-[#1F4E79]" />
              Calendario Legal
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {eventosProximos.map((evento, i) => {
                const fecha = new Date(evento.fecha);
                const diasRestantes = Math.ceil(
                  (fecha.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
                );
                return (
                  <div
                    key={i}
                    className="flex items-center gap-3 rounded-lg border p-3"
                  >
                    <div
                      className={`flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded text-xs ${
                        evento.tipo === "cotizacion"
                          ? "bg-orange-100 text-orange-700"
                          : "bg-blue-100 text-blue-700"
                      }`}
                    >
                      <span className="font-bold">{fecha.getDate()}</span>
                      <span className="text-[10px]">
                        {fecha.toLocaleDateString("es-CL", { month: "short" })}
                      </span>
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">{evento.nombre}</p>
                      <p className="text-xs text-gray-400">
                        {diasRestantes > 0
                          ? `En ${diasRestantes} días`
                          : "Hoy"}
                      </p>
                    </div>
                    {evento.tipo === "cotizacion" && (
                      <span className="rounded bg-orange-100 px-1.5 py-0.5 text-[10px] font-medium text-orange-700">
                        Cotización
                      </span>
                    )}
                    {evento.tipo === "legal" && (
                      <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-medium text-blue-700">
                        Legal
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Sección 3: Checklist */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ClipboardCheck className="h-5 w-5 text-[#1F4E79]" />
              Checklist del Empleador
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {checklist.map((item) => {
                const content = (
                  <div
                    className={`flex items-center gap-3 rounded-lg border p-3 ${
                      item.href ? "cursor-pointer hover:bg-gray-50" : ""
                    }`}
                  >
                    {ESTADO_ICON[item.estado]}
                    <div className="flex-1">
                      <p className="text-sm font-medium">{item.label}</p>
                      <p className="text-xs text-gray-500">
                        {item.description}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                        ESTADO_COLORS[item.estado]
                      }`}
                    >
                      {item.estado === "ok"
                        ? "Cumple"
                        : item.estado === "warn"
                        ? "Pendiente"
                        : "No cumple"}
                    </span>
                  </div>
                );

                return item.href ? (
                  <Link key={item.label} href={item.href}>
                    {content}
                  </Link>
                ) : (
                  <div key={item.label}>{content}</div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
