"use client";
import { use } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Building2, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  params: Promise<{ id: string }>;
}

export default function AdminEmpresaDetallePage({ params }: Props) {
  const { id } = use(params);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/admin">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-[#1F4E79]">Detalle de Empresa</h1>
          <p className="text-gray-500">Administración de empresa (ID: {id})</p>
        </div>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Building2 className="h-5 w-5" /> Información de la Empresa
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Building2 className="mb-4 h-12 w-12 text-gray-300" />
            <p className="text-lg font-medium text-gray-600">Detalle de empresa</p>
            <p className="text-sm text-gray-400">Disponible en Sprint 1</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
