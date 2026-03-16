"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Users,
  Plus,
  Search,
  ChevronLeft,
  ChevronRight,
  UserPlus,
} from "lucide-react";
import { formatRut } from "@/lib/utils/format";

interface Trabajador {
  id: string;
  rut: string;
  nombre: string;
  apellidoPaterno: string;
  apellidoMaterno: string | null;
  estado: string;
  afp: string;
  salud: string;
  fechaIngreso: string;
  contratos?: { cargo: string; sueldoBase: number; tipo: string }[];
}

interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

const ESTADO_COLORS: Record<string, string> = {
  ACTIVO: "bg-green-100 text-green-700",
  LICENCIA: "bg-yellow-100 text-yellow-700",
  VACACIONES: "bg-blue-100 text-blue-700",
  DESVINCULADO: "bg-red-100 text-red-700",
};

const ESTADO_LABELS: Record<string, string> = {
  ACTIVO: "Activo",
  LICENCIA: "Licencia",
  VACACIONES: "Vacaciones",
  DESVINCULADO: "Desvinculado",
};

export default function TrabajadoresPage() {
  const [trabajadores, setTrabajadores] = useState<Trabajador[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 0,
  });
  const [search, setSearch] = useState("");
  const [estado, setEstado] = useState("TODOS");
  const [loading, setLoading] = useState(true);

  const fetchTrabajadores = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: "10",
      });
      if (search) params.set("search", search);
      if (estado !== "TODOS") params.set("estado", estado);

      const res = await fetch(`/api/trabajadores?${params}`);
      const json = await res.json();

      if (json.success) {
        setTrabajadores(json.data);
        setPagination(json.pagination);
      }
    } catch (error) {
      console.error("Error fetching trabajadores:", error);
    } finally {
      setLoading(false);
    }
  }, [search, estado]);

  useEffect(() => {
    fetchTrabajadores(1);
  }, [fetchTrabajadores]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchTrabajadores(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1F4E79]">Trabajadores</h1>
          <p className="text-gray-500">Gestiona los empleados de tu empresa</p>
        </div>
        <Link href="/trabajadores/nuevo">
          <Button className="bg-[#0F6E56] hover:bg-[#0F6E56]/90">
            <Plus className="mr-2 h-4 w-4" /> Nuevo Trabajador
          </Button>
        </Link>
      </div>

      {/* Filtros */}
      <Card>
        <CardContent className="p-4">
          <form
            onSubmit={handleSearch}
            className="flex flex-col gap-3 sm:flex-row sm:items-center"
          >
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <Input
                placeholder="Buscar por nombre o RUT..."
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Select value={estado} onValueChange={(v: string | null) => { if (v !== null) setEstado(v); }}>
              <SelectTrigger className="w-full sm:w-40">
                <SelectValue placeholder="Estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="TODOS">Todos</SelectItem>
                <SelectItem value="ACTIVO">Activos</SelectItem>
                <SelectItem value="LICENCIA">En licencia</SelectItem>
                <SelectItem value="VACACIONES">Vacaciones</SelectItem>
                <SelectItem value="DESVINCULADO">Desvinculados</SelectItem>
              </SelectContent>
            </Select>
            <Button type="submit" variant="outline">
              <Search className="mr-2 h-4 w-4" /> Buscar
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Tabla */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Users className="h-5 w-5" /> Lista de Trabajadores
            <Badge variant="secondary" className="ml-2">
              {pagination.total}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-[#1F4E79]" />
            </div>
          ) : trabajadores.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <UserPlus className="mb-4 h-12 w-12 text-gray-300" />
              <p className="text-lg font-medium text-gray-600">
                No hay trabajadores registrados
              </p>
              <p className="mb-4 text-sm text-gray-400">
                Comienza agregando tu primer empleado
              </p>
              <Link href="/trabajadores/nuevo">
                <Button className="bg-[#0F6E56] hover:bg-[#0F6E56]/90">
                  <Plus className="mr-2 h-4 w-4" /> Agregar Trabajador
                </Button>
              </Link>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-gray-500">
                      <th className="pb-3 pr-4">RUT</th>
                      <th className="pb-3 pr-4">Nombre</th>
                      <th className="hidden pb-3 pr-4 md:table-cell">Cargo</th>
                      <th className="pb-3 pr-4">Estado</th>
                      <th className="hidden pb-3 pr-4 lg:table-cell">AFP</th>
                      <th className="hidden pb-3 lg:table-cell">Salud</th>
                    </tr>
                  </thead>
                  <tbody>
                    {trabajadores.map((t) => (
                      <tr key={t.id} className="border-b hover:bg-gray-50">
                        <td className="py-3 pr-4">
                          <Link
                            href={`/trabajadores/${t.id}`}
                            className="text-[#1F4E79] hover:underline"
                          >
                            {formatRut(t.rut)}
                          </Link>
                        </td>
                        <td className="py-3 pr-4">
                          <Link
                            href={`/trabajadores/${t.id}`}
                            className="hover:underline"
                          >
                            {t.nombre} {t.apellidoPaterno}{" "}
                            {t.apellidoMaterno || ""}
                          </Link>
                        </td>
                        <td className="hidden py-3 pr-4 md:table-cell">
                          {t.contratos?.[0]?.cargo || "—"}
                        </td>
                        <td className="py-3 pr-4">
                          <span
                            className={`rounded-full px-2 py-1 text-xs ${ESTADO_COLORS[t.estado] || "bg-gray-100 text-gray-700"}`}
                          >
                            {ESTADO_LABELS[t.estado] || t.estado}
                          </span>
                        </td>
                        <td className="hidden py-3 pr-4 lg:table-cell">
                          {t.afp}
                        </td>
                        <td className="hidden py-3 lg:table-cell">
                          {t.salud}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Paginación */}
              {pagination.totalPages > 1 && (
                <div className="mt-4 flex items-center justify-between">
                  <p className="text-sm text-gray-500">
                    Mostrando {(pagination.page - 1) * pagination.limit + 1} a{" "}
                    {Math.min(
                      pagination.page * pagination.limit,
                      pagination.total
                    )}{" "}
                    de {pagination.total}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={pagination.page === 1}
                      onClick={() => fetchTrabajadores(pagination.page - 1)}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={pagination.page === pagination.totalPages}
                      onClick={() => fetchTrabajadores(pagination.page + 1)}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
