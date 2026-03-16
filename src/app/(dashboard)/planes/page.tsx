"use client";

import { useSession } from "next-auth/react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Check, Star, Mail } from "lucide-react";

const PLANES = [
  {
    id: "STARTER",
    nombre: "Starter",
    precio: "$20.000",
    periodo: "/mes",
    trabajadores: "1-5 trabajadores",
    features: [
      "Gestión de contratos y liquidaciones",
      "Control de asistencia",
      "Vacaciones y permisos",
      "10 consultas IA por día",
      "Email resumen semanal",
      "Canal de denuncia Ley Karin",
    ],
    popular: false,
  },
  {
    id: "PROFESIONAL",
    nombre: "Profesional",
    precio: "$50.000",
    periodo: "/mes",
    trabajadores: "6-20 trabajadores",
    features: [
      "Todo de Starter +",
      "Cotizaciones Previred",
      "Finiquitos con cálculo legal",
      "30 consultas IA por día",
      "Email bisemanal + urgentes",
      "Portal del Trabajador",
      "Documentos RIOHS",
    ],
    popular: true,
  },
  {
    id: "BUSINESS",
    nombre: "Business",
    precio: "$90.000",
    periodo: "/mes",
    trabajadores: "21-50 trabajadores",
    features: [
      "Todo de Profesional +",
      "Consultas IA ilimitadas",
      "Email urgentes + bisemanal",
      "Dashboard compliance avanzado",
      "Soporte prioritario",
      "Multi-usuario (admin + supervisores)",
    ],
    popular: false,
  },
];

export default function PlanesPage() {
  const { data: session } = useSession();
  const planActual = (session?.user as { plan?: string })?.plan || "STARTER";

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-[#1F4E79]">Planes PymeLaboral</h1>
        <p className="mt-1 text-gray-500">
          Elige el plan que mejor se adapte a tu empresa
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {PLANES.map((plan) => {
          const esActual = plan.id === planActual;
          return (
            <Card
              key={plan.id}
              className={`relative ${
                plan.popular
                  ? "border-2 border-[#1F4E79] shadow-lg"
                  : "border"
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#1F4E79] px-3 py-1 text-xs font-medium text-white">
                    <Star className="h-3 w-3 fill-white" /> Popular
                  </span>
                </div>
              )}
              <CardHeader className="text-center pb-2">
                <CardTitle className="text-lg text-[#1F4E79]">
                  {plan.nombre}
                </CardTitle>
                <p className="text-sm text-gray-500">{plan.trabajadores}</p>
                <div className="mt-3">
                  <span className="text-3xl font-bold text-gray-900">
                    {plan.precio}
                  </span>
                  <span className="text-sm text-gray-500">{plan.periodo}</span>
                </div>
              </CardHeader>
              <CardContent>
                <ul className="mb-6 space-y-2.5">
                  {plan.features.map((f, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-green-500" />
                      <span className="text-gray-600">{f}</span>
                    </li>
                  ))}
                </ul>
                {esActual ? (
                  <Button
                    disabled
                    className="w-full bg-gray-100 text-gray-500"
                    variant="outline"
                  >
                    Tu plan actual
                  </Button>
                ) : (
                  <Button
                    className={`w-full ${
                      plan.popular
                        ? "bg-[#1F4E79] hover:bg-[#163a5c]"
                        : "bg-gray-800 hover:bg-gray-700"
                    }`}
                  >
                    Upgrade a {plan.nombre}
                  </Button>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="rounded-lg border bg-white p-6 text-center">
        <div className="flex items-center justify-center gap-2 text-gray-600">
          <Mail className="h-5 w-5" />
          <p className="text-sm">
            Los pagos se habilitarán próximamente. Por ahora, contacta a{" "}
            <a
              href="mailto:soporte@pymelaboral.cl"
              className="font-medium text-[#1F4E79] hover:underline"
            >
              soporte@pymelaboral.cl
            </a>{" "}
            para cambiar de plan.
          </p>
        </div>
      </div>
    </div>
  );
}
