"use client";

import { useEffect, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/dashboard/stat-card";
import { AlertCard } from "@/components/dashboard/alert-card";
import {
  Users,
  DollarSign,
  Building2,
  FileText,
  Plus,
  ArrowRight,
  UserPlus,
  Calendar,
  Clock,
  Loader2,
  Umbrella,
  CalendarDays,
  Briefcase,
} from "lucide-react";
import { formatCLP, formatDate, formatFecha } from "@/lib/utils/format";

interface DashboardData {
  stats: {
    trabajadoresActivos: number;
    costoNominaMes: number;
    cotizacionesPendientes: number;
    contratosVigentes: number;
  };
  alertas: {
    title: string;
    description: string;
    level: "urgente" | "importante" | "info";
    href?: string;
  }[];
  feriados: {
    fecha: string;
    nombre: string;
    irrenunciable: boolean;
  }[];
  vencimientos: {
    fecha: string;
    nombre: string;
    tipo: string;
  }[];
}

interface WorkerDashboardData {
  trabajador: {
    nombre: string;
    cargo: string;
    fechaIngreso: string;
    sueldoBase: number;
  };
  ultimaLiquidacion: {
    periodo: string;
    liquido: number;
  } | null;
  vacaciones: {
    diasPendientes: number;
    diasTotalesAnuales: number;
    esProporcional: boolean;
    diasProporcionales: number;
    solicitudesPendientes: number;
  };
  asistenciaMes: {
    diasTrabajados: number;
    horasExtra: number;
  };
  feriados: {
    fecha: string;
    nombre: string;
    irrenunciable: boolean;
  }[];
}

// =================== WORKER DASHBOARD ===================
function WorkerDashboard() {
  const { data: session } = useSession();
  const [data, setData] = useState<WorkerDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch("/api/dashboard/worker");
      const json = await res.json();
      if (json.success) setData(json.data);
    } catch (error) {
      console.error("Error fetching worker dashboard:", error);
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

  if (!data) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[#1F4E79]">
            Bienvenido, {session?.user?.nombre || "Usuario"}
          </h1>
          <p className="text-gray-500">Tu cuenta aún no está vinculada a un trabajador</p>
        </div>
        <Card className="border-dashed border-2 border-gray-300">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Users className="mb-4 h-16 w-16 text-gray-300" />
            <h2 className="mb-2 text-xl font-bold text-[#1F4E79]">
              Sin vinculación
            </h2>
            <p className="max-w-md text-gray-500">
              Contacta al administrador de tu empresa para vincular tu cuenta con tu ficha de trabajador.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1F4E79]">
          Hola, {data.trabajador.nombre}
        </h1>
        <p className="text-gray-500">
          {data.trabajador.cargo} · Desde el {formatFecha(data.trabajador.fechaIngreso)}
        </p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Último sueldo líquido"
          value={data.ultimaLiquidacion ? formatCLP(data.ultimaLiquidacion.liquido) : "—"}
          subtitle={data.ultimaLiquidacion?.periodo || "Sin liquidaciones"}
          icon={DollarSign}
          iconColor="text-[#0F6E56]"
        />
        <StatCard
          title="Vacaciones pendientes"
          value={
            data.vacaciones.esProporcional
              ? `${Math.round(data.vacaciones.diasProporcionales)} días`
              : `${data.vacaciones.diasPendientes} días`
          }
          subtitle={`De ${data.vacaciones.diasTotalesAnuales} anuales`}
          icon={Umbrella}
        />
        <StatCard
          title="Días trabajados (mes)"
          value={data.asistenciaMes.diasTrabajados.toString()}
          subtitle={data.asistenciaMes.horasExtra > 0 ? `${data.asistenciaMes.horasExtra} hrs extra` : "Sin horas extra"}
          icon={CalendarDays}
        />
        <StatCard
          title="Sueldo base"
          value={formatCLP(data.trabajador.sueldoBase)}
          icon={Briefcase}
        />
      </div>

      {/* Solicitudes pendientes */}
      {data.vacaciones.solicitudesPendientes > 0 && (
        <Card className="border-yellow-200 bg-yellow-50">
          <CardContent className="flex items-center gap-3 py-4">
            <Clock className="h-5 w-5 text-yellow-600" />
            <div className="flex-1">
              <p className="text-sm font-medium text-yellow-800">
                Tienes {data.vacaciones.solicitudesPendientes} solicitud{data.vacaciones.solicitudesPendientes > 1 ? "es" : ""} de vacaciones pendiente{data.vacaciones.solicitudesPendientes > 1 ? "s" : ""}
              </p>
            </div>
            <Link href="/vacaciones">
              <Button size="sm" variant="outline">
                Ver
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {/* Quick actions + Feriados */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Quick actions */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Acciones rápidas</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Link href="/asistencia">
              <Button
                variant="outline"
                className="flex h-auto w-full items-center justify-start gap-3 p-4"
              >
                <CalendarDays className="h-5 w-5 text-[#1F4E79]" />
                <div className="text-left">
                  <p className="font-medium">Marcar asistencia</p>
                  <p className="text-xs text-gray-500">Registra tu entrada/salida</p>
                </div>
              </Button>
            </Link>
            <Link href="/vacaciones">
              <Button
                variant="outline"
                className="flex h-auto w-full items-center justify-start gap-3 p-4"
              >
                <Umbrella className="h-5 w-5 text-[#0F6E56]" />
                <div className="text-left">
                  <p className="font-medium">Solicitar vacaciones</p>
                  <p className="text-xs text-gray-500">Revisa tu saldo y solicita días</p>
                </div>
              </Button>
            </Link>
            <Link href="/liquidaciones">
              <Button
                variant="outline"
                className="flex h-auto w-full items-center justify-start gap-3 p-4"
              >
                <DollarSign className="h-5 w-5 text-[#0F6E56]" />
                <div className="text-left">
                  <p className="font-medium">Mis liquidaciones</p>
                  <p className="text-xs text-gray-500">Historial de remuneraciones</p>
                </div>
              </Button>
            </Link>
            <Link href="/contratos">
              <Button
                variant="outline"
                className="flex h-auto w-full items-center justify-start gap-3 p-4"
              >
                <FileText className="h-5 w-5 text-[#1F4E79]" />
                <div className="text-left">
                  <p className="font-medium">Mi contrato</p>
                  <p className="text-xs text-gray-500">Ver detalles de tu contrato</p>
                </div>
              </Button>
            </Link>
          </CardContent>
        </Card>

        {/* Feriados */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Calendar className="h-5 w-5 text-blue-500" />
              Próximos Feriados
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.feriados.length > 0 ? (
              <div className="space-y-3">
                {data.feriados.map((f, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-3 rounded-lg border p-3"
                  >
                    <div className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded bg-blue-100 text-blue-700">
                      <span className="text-xs font-bold">
                        {new Date(f.fecha).getDate()}
                      </span>
                      <span className="text-[10px]">
                        {new Date(f.fecha).toLocaleDateString("es-CL", {
                          month: "short",
                        })}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-medium">{f.nombre}</p>
                      {f.irrenunciable && (
                        <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-medium text-red-700">
                          Irrenunciable
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-4 text-center text-sm text-gray-400">
                Sin feriados próximos
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// =================== ADMIN/OWNER DASHBOARD ===================
function AdminDashboard() {
  const { data: session } = useSession();
  const [dashData, setDashData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboard = useCallback(async () => {
    try {
      const res = await fetch("/api/dashboard");
      const json = await res.json();
      if (json.success) setDashData(json.data);
    } catch (error) {
      console.error("Error fetching dashboard:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-[#1F4E79]" />
      </div>
    );
  }

  const isEmpty =
    dashData && dashData.stats.trabajadoresActivos === 0;

  // Onboarding empty state
  if (isEmpty) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[#1F4E79]">
            Bienvenido, {session?.user?.nombre || "Usuario"}
          </h1>
          <p className="text-gray-500">Comienza configurando tu empresa</p>
        </div>

        <Card className="border-dashed border-2 border-[#0F6E56]/30">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <UserPlus className="mb-4 h-16 w-16 text-[#0F6E56]/50" />
            <h2 className="mb-2 text-xl font-bold text-[#1F4E79]">
              Agrega tu primer trabajador
            </h2>
            <p className="mb-6 max-w-md text-gray-500">
              Para comenzar a usar PymeLaboral, registra a tus empleados. Luego
              podrás crear contratos, calcular liquidaciones y gestionar el
              cumplimiento legal.
            </p>
            <div className="flex gap-3">
              <Link href="/trabajadores/nuevo">
                <Button className="bg-[#0F6E56] hover:bg-[#0F6E56]/90">
                  <Plus className="mr-2 h-4 w-4" /> Agregar Trabajador
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-4 sm:grid-cols-3">
          <Card className="text-center">
            <CardContent className="py-6">
              <div className="mb-3 text-3xl font-bold text-[#1F4E79]">1</div>
              <p className="font-medium">Registra trabajadores</p>
              <p className="text-xs text-gray-400">
                Ingresa datos personales y previsión
              </p>
            </CardContent>
          </Card>
          <Card className="text-center">
            <CardContent className="py-6">
              <div className="mb-3 text-3xl font-bold text-[#1F4E79]">2</div>
              <p className="font-medium">Crea contratos</p>
              <p className="text-xs text-gray-400">
                Wizard paso a paso con PDF
              </p>
            </CardContent>
          </Card>
          <Card className="text-center">
            <CardContent className="py-6">
              <div className="mb-3 text-3xl font-bold text-[#1F4E79]">3</div>
              <p className="font-medium">Gestiona cumplimiento</p>
              <p className="text-xs text-gray-400">
                Alertas automáticas y liquidaciones
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div>
        <h1 className="text-2xl font-bold text-[#1F4E79]">
          Bienvenido, {session?.user?.nombre || "Usuario"}
        </h1>
        <p className="text-gray-500">
          Resumen de tu empresa al{" "}
          {new Date().toLocaleDateString("es-CL", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </p>
      </div>

      {/* Alerts */}
      {dashData && dashData.alertas.length > 0 && (
        <div className="space-y-3">
          {dashData.alertas.map((alerta, i) => (
            <AlertCard key={i} {...alerta} />
          ))}
        </div>
      )}

      {/* Stats */}
      {dashData && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Trabajadores activos"
            value={dashData.stats.trabajadoresActivos.toString()}
            icon={Users}
          />
          <StatCard
            title="Costo nómina mes"
            value={formatCLP(dashData.stats.costoNominaMes)}
            subtitle={new Date().toLocaleDateString("es-CL", {
              month: "long",
              year: "numeric",
            })}
            icon={DollarSign}
            iconColor="text-[#0F6E56]"
          />
          <StatCard
            title="Cotizaciones pendientes"
            value={dashData.stats.cotizacionesPendientes.toString()}
            icon={Building2}
          />
          <StatCard
            title="Contratos vigentes"
            value={dashData.stats.contratosVigentes.toString()}
            icon={FileText}
          />
        </div>
      )}

      {/* Bottom section: Vencimientos + Feriados + Quick actions */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Vencimientos y Feriados */}
        <div className="space-y-6 lg:col-span-2">
          <div className="grid gap-6 md:grid-cols-2">
            {/* Vencimientos */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Clock className="h-5 w-5 text-orange-500" />
                  Próximos Vencimientos
                </CardTitle>
              </CardHeader>
              <CardContent>
                {dashData && dashData.vencimientos.length > 0 ? (
                  <div className="space-y-3">
                    {dashData.vencimientos.map((v, i) => (
                      <div
                        key={i}
                        className="flex items-start gap-3 rounded-lg border p-3"
                      >
                        <div className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded bg-orange-100 text-orange-700">
                          <span className="text-xs font-bold">
                            {new Date(v.fecha).getDate()}
                          </span>
                          <span className="text-[10px]">
                            {new Date(v.fecha).toLocaleDateString("es-CL", {
                              month: "short",
                            })}
                          </span>
                        </div>
                        <div>
                          <p className="text-sm font-medium">{v.nombre}</p>
                          <p className="text-xs text-gray-400">
                            {formatDate(new Date(v.fecha))}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="py-4 text-center text-sm text-gray-400">
                    Sin vencimientos próximos
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Feriados */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Calendar className="h-5 w-5 text-blue-500" />
                  Próximos Feriados
                </CardTitle>
              </CardHeader>
              <CardContent>
                {dashData && dashData.feriados.length > 0 ? (
                  <div className="space-y-3">
                    {dashData.feriados.map((f, i) => (
                      <div
                        key={i}
                        className="flex items-start gap-3 rounded-lg border p-3"
                      >
                        <div className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded bg-blue-100 text-blue-700">
                          <span className="text-xs font-bold">
                            {new Date(f.fecha).getDate()}
                          </span>
                          <span className="text-[10px]">
                            {new Date(f.fecha).toLocaleDateString("es-CL", {
                              month: "short",
                            })}
                          </span>
                        </div>
                        <div>
                          <p className="text-sm font-medium">{f.nombre}</p>
                          {f.irrenunciable && (
                            <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-medium text-red-700">
                              Irrenunciable
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="py-4 text-center text-sm text-gray-400">
                    Sin feriados próximos
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Quick actions */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Acciones rápidas</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Link href="/trabajadores/nuevo">
              <Button
                variant="outline"
                className="flex h-auto w-full items-center justify-start gap-3 p-4"
              >
                <Plus className="h-5 w-5 text-[#0F6E56]" />
                <div className="text-left">
                  <p className="font-medium">Nuevo trabajador</p>
                  <p className="text-xs text-gray-500">Agregar un empleado</p>
                </div>
              </Button>
            </Link>
            <Link href="/contratos/nuevo">
              <Button
                variant="outline"
                className="flex h-auto w-full items-center justify-start gap-3 p-4"
              >
                <FileText className="h-5 w-5 text-[#1F4E79]" />
                <div className="text-left">
                  <p className="font-medium">Nuevo contrato</p>
                  <p className="text-xs text-gray-500">
                    Crear un contrato de trabajo
                  </p>
                </div>
              </Button>
            </Link>
            <Link href="/liquidaciones/nueva">
              <Button
                variant="outline"
                className="flex h-auto w-full items-center justify-start gap-3 p-4"
              >
                <DollarSign className="h-5 w-5 text-[#0F6E56]" />
                <div className="text-left">
                  <p className="font-medium">Nueva liquidación</p>
                  <p className="text-xs text-gray-500">
                    Calcular remuneración mensual
                  </p>
                </div>
              </Button>
            </Link>
            <Link href="/compliance">
              <Button
                variant="outline"
                className="flex h-auto w-full items-center justify-start gap-3 p-4"
              >
                <ArrowRight className="h-5 w-5 text-[#1F4E79]" />
                <div className="text-left">
                  <p className="font-medium">Ver compliance</p>
                  <p className="text-xs text-gray-500">
                    Estado de cumplimiento legal
                  </p>
                </div>
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// =================== MAIN COMPONENT ===================
export default function DashboardPage() {
  const { data: session } = useSession();
  const isWorker = session?.user?.role === "WORKER";

  return isWorker ? <WorkerDashboard /> : <AdminDashboard />;
}
