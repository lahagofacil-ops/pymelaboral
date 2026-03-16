"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CalendarDays } from "lucide-react";

interface CalendarEvent {
  fecha: string;
  nombre: string;
  tipo: "feriado" | "vencimiento" | "plazo";
}

interface CalendarWidgetProps {
  eventos: CalendarEvent[];
}

const tipoColors: Record<string, string> = {
  feriado: "bg-red-100 text-red-700",
  vencimiento: "bg-orange-100 text-orange-700",
  plazo: "bg-blue-100 text-blue-700",
};

export function CalendarWidget({ eventos }: CalendarWidgetProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <CalendarDays className="h-5 w-5 text-[#1F4E79]" />
          Próximos eventos
        </CardTitle>
      </CardHeader>
      <CardContent>
        {eventos.length === 0 ? (
          <p className="text-sm text-gray-500">No hay eventos próximos</p>
        ) : (
          <ul className="space-y-3">
            {eventos.map((evento, i) => (
              <li key={i} className="flex items-center gap-3">
                <div className="text-center">
                  <p className="text-xs text-gray-400">
                    {new Date(evento.fecha).toLocaleDateString("es-CL", {
                      month: "short",
                    })}
                  </p>
                  <p className="text-lg font-bold text-[#1F4E79]">
                    {new Date(evento.fecha).getDate()}
                  </p>
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium">{evento.nombre}</p>
                  <span
                    className={`inline-block rounded px-2 py-0.5 text-xs ${tipoColors[evento.tipo] || "bg-gray-100 text-gray-700"}`}
                  >
                    {evento.tipo === "feriado"
                      ? "Feriado"
                      : evento.tipo === "vencimiento"
                        ? "Vencimiento"
                        : "Plazo"}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
