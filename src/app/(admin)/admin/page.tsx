"use client";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Building2 } from "lucide-react";

export default function AdminPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1F4E79]">Panel de Administración</h1>
        <p className="text-gray-500">Gestión de empresas y configuración global</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Building2 className="h-5 w-5" /> Empresas Registradas
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-gray-500">
                  <th className="pb-3 pr-4">RUT Empresa</th>
                  <th className="pb-3 pr-4">Razón Social</th>
                  <th className="pb-3 pr-4">Plan</th>
                  <th className="pb-3 pr-4">Trabajadores</th>
                  <th className="pb-3">Estado</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b">
                  <td className="py-3 pr-4">
                    <Link href="/admin/empresas/1" className="text-[#1F4E79] hover:underline">76.543.210-K</Link>
                  </td>
                  <td className="py-3 pr-4">Constructora Ejemplo SpA</td>
                  <td className="py-3 pr-4">Profesional</td>
                  <td className="py-3 pr-4">12</td>
                  <td className="py-3"><span className="rounded-full bg-green-100 px-2 py-1 text-xs text-green-700">Activa</span></td>
                </tr>
                <tr className="border-b">
                  <td className="py-3 pr-4">
                    <Link href="/admin/empresas/2" className="text-[#1F4E79] hover:underline">77.654.321-5</Link>
                  </td>
                  <td className="py-3 pr-4">Servicios Integrales Ltda</td>
                  <td className="py-3 pr-4">Básico</td>
                  <td className="py-3 pr-4">5</td>
                  <td className="py-3"><span className="rounded-full bg-green-100 px-2 py-1 text-xs text-green-700">Activa</span></td>
                </tr>
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
