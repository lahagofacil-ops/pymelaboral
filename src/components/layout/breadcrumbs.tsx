"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Home } from "lucide-react";

const SEGMENT_LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  trabajadores: "Trabajadores",
  contratos: "Contratos",
  liquidaciones: "Liquidaciones",
  cotizaciones: "Cotizaciones",
  asistencia: "Asistencia",
  vacaciones: "Vacaciones",
  finiquitos: "Finiquitos",
  "ley-karin": "Ley Karin",
  compliance: "Compliance",
  documentos: "Documentos",
  configuracion: "Configuración",
  planes: "Planes",
  nuevo: "Nuevo",
  nueva: "Nueva",
  libro: "Libro de Remuneraciones",
};

export function Breadcrumbs() {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);

  // Don't show breadcrumbs on dashboard (it's the root)
  if (segments.length <= 1) return null;

  const crumbs = segments.map((seg, idx) => {
    const href = "/" + segments.slice(0, idx + 1).join("/");
    const label = SEGMENT_LABELS[seg] || seg;
    const isLast = idx === segments.length - 1;
    // Check if segment looks like an ID (cuid or uuid)
    const isId = seg.length > 15 && !SEGMENT_LABELS[seg];

    return { href, label: isId ? "Detalle" : label, isLast };
  });

  return (
    <nav className="flex items-center gap-1 text-sm text-gray-500 mb-4">
      <Link
        href="/dashboard"
        className="flex items-center gap-1 hover:text-[#1F4E79] transition-colors"
      >
        <Home className="h-3.5 w-3.5" />
      </Link>
      {crumbs.map((crumb, i) => (
        <span key={i} className="flex items-center gap-1">
          <ChevronRight className="h-3 w-3 text-gray-400" />
          {crumb.isLast ? (
            <span className="font-medium text-[#1F4E79]">{crumb.label}</span>
          ) : (
            <Link
              href={crumb.href}
              className="hover:text-[#1F4E79] transition-colors"
            >
              {crumb.label}
            </Link>
          )}
        </span>
      ))}
    </nav>
  );
}
