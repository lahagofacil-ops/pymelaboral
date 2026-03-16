"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Settings,
  Building2,
  Briefcase,
  Palette,
  Users,
  Loader2,
  Save,
  UserPlus,
  CheckCircle,
} from "lucide-react";

const REGIONES_CHILE = [
  "Arica y Parinacota", "Tarapacá", "Antofagasta", "Atacama", "Coquimbo",
  "Valparaíso", "Metropolitana", "O'Higgins", "Maule", "Ñuble", "Biobío",
  "La Araucanía", "Los Ríos", "Los Lagos",
  "Aysén del General Carlos Ibáñez del Campo",
  "Magallanes y de la Antártica Chilena",
];

interface Empresa {
  id: string;
  rut: string;
  razonSocial: string;
  nombreFantasia: string | null;
  giro: string | null;
  direccion: string | null;
  comuna: string | null;
  region: string | null;
  telefono: string | null;
  email: string | null;
  representanteNombre: string | null;
  representanteRut: string | null;
  representanteCargo: string | null;
  mutualidad: string | null;
  tasaMutual: number;
  sistemaGratificacion: string;
  logoUrl: string | null;
  colorPrincipal: string | null;
}

interface Usuario {
  id: string;
  email: string;
  nombre: string;
  role: string;
  activo: boolean;
  trabajadorId: string | null;
}

export default function ConfiguracionPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [empresa, setEmpresa] = useState<Empresa | null>(null);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [tab, setTab] = useState<"datos" | "laboral" | "personal" | "usuarios">("datos");

  // Form state
  const [form, setForm] = useState({
    razonSocial: "", nombreFantasia: "", giro: "", direccion: "", comuna: "",
    region: "", telefono: "", email: "",
    representanteNombre: "", representanteRut: "", representanteCargo: "Gerente General",
    mutualidad: "ACHS", tasaMutual: 0.0095, sistemaGratificacion: "ART50",
    colorPrincipal: "#1F4E79",
  });

  // Invite form
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteNombre, setInviteNombre] = useState("");
  const [inviteRole, setInviteRole] = useState<"ADMIN" | "WORKER">("ADMIN");
  const [inviting, setInviting] = useState(false);
  const [inviteResult, setInviteResult] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [empRes, usrRes] = await Promise.all([
        fetch("/api/empresa"),
        fetch("/api/empresa/usuarios"),
      ]);
      const empJson = await empRes.json();
      const usrJson = await usrRes.json();

      if (empJson.success && empJson.data) {
        const e = empJson.data;
        setEmpresa(e);
        setForm({
          razonSocial: e.razonSocial || "",
          nombreFantasia: e.nombreFantasia || "",
          giro: e.giro || "",
          direccion: e.direccion || "",
          comuna: e.comuna || "",
          region: e.region || "",
          telefono: e.telefono || "",
          email: e.email || "",
          representanteNombre: e.representanteNombre || "",
          representanteRut: e.representanteRut || "",
          representanteCargo: e.representanteCargo || "Gerente General",
          mutualidad: e.mutualidad || "ACHS",
          tasaMutual: Number(e.tasaMutual) || 0.0095,
          sistemaGratificacion: e.sistemaGratificacion || "ART50",
          colorPrincipal: e.colorPrincipal || "#1F4E79",
        });
      }
      if (usrJson.success) setUsuarios(usrJson.data);
    } catch (err) {
      console.error("Error:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);
    try {
      const res = await fetch("/api/empresa", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (json.success) {
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      } else {
        alert(json.error || "Error al guardar");
      }
    } catch {
      alert("Error al guardar");
    } finally {
      setSaving(false);
    }
  };

  const handleInvite = async () => {
    if (!inviteEmail || !inviteNombre) return;
    setInviting(true);
    setInviteResult(null);
    try {
      const res = await fetch("/api/empresa/usuarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: inviteEmail, nombre: inviteNombre, role: inviteRole }),
      });
      const json = await res.json();
      if (json.success) {
        setInviteResult(`Usuario creado. Contraseña temporal: ${json.data.tempPassword}`);
        setInviteEmail("");
        setInviteNombre("");
        await fetchData();
      } else {
        alert(json.error);
      }
    } catch {
      alert("Error al invitar");
    } finally {
      setInviting(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append("logo", file);
    try {
      const res = await fetch("/api/empresa/logo", { method: "POST", body: formData });
      const json = await res.json();
      if (json.success) {
        setEmpresa((prev) => prev ? { ...prev, logoUrl: json.data.logoUrl } : prev);
      } else {
        alert(json.error);
      }
    } catch {
      alert("Error al subir logo");
    }
  };

  const updateForm = (field: string, value: string | number) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-[#1F4E79]" />
      </div>
    );
  }

  const tabs = [
    { id: "datos" as const, label: "Datos", icon: Building2 },
    { id: "laboral" as const, label: "Laboral", icon: Briefcase },
    { id: "personal" as const, label: "Personalización", icon: Palette },
    { id: "usuarios" as const, label: "Usuarios", icon: Users },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1F4E79]">Configuración</h1>
          <p className="text-gray-500">Configura los datos y parámetros de tu empresa</p>
        </div>
        {tab !== "usuarios" && (
          <Button className="bg-[#1F4E79]" onClick={handleSave} disabled={saving}>
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : saved ? <CheckCircle className="mr-2 h-4 w-4" /> : <Save className="mr-2 h-4 w-4" />}
            {saved ? "Guardado" : "Guardar cambios"}
          </Button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 rounded-lg border bg-gray-50 p-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors ${
              tab === t.id ? "bg-white text-[#1F4E79] shadow-sm" : "text-gray-500 hover:text-gray-700"
            }`}
          >
            <t.icon className="h-4 w-4" />
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab: Datos */}
      {tab === "datos" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Building2 className="h-5 w-5 text-[#1F4E79]" />
              Datos de la Empresa
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg bg-blue-50 p-3 text-sm text-blue-700">
              Estos datos se usan en contratos, liquidaciones, finiquitos y otros documentos legales.
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-sm font-medium">RUT Empresa</label>
                <input className="mt-1 w-full rounded-md border bg-gray-100 p-2 text-sm" value={empresa?.rut || ""} disabled />
                <p className="mt-1 text-xs text-gray-400">No editable</p>
              </div>
              <div>
                <label className="text-sm font-medium">Razón Social *</label>
                <input className="mt-1 w-full rounded-md border p-2 text-sm" value={form.razonSocial} onChange={(e) => updateForm("razonSocial", e.target.value)} />
              </div>
              <div>
                <label className="text-sm font-medium">Nombre Fantasía</label>
                <input className="mt-1 w-full rounded-md border p-2 text-sm" value={form.nombreFantasia} onChange={(e) => updateForm("nombreFantasia", e.target.value)} />
              </div>
              <div>
                <label className="text-sm font-medium">Giro *</label>
                <input className="mt-1 w-full rounded-md border p-2 text-sm" value={form.giro} onChange={(e) => updateForm("giro", e.target.value)} />
              </div>
              <div className="sm:col-span-2">
                <label className="text-sm font-medium">Dirección *</label>
                <input className="mt-1 w-full rounded-md border p-2 text-sm" value={form.direccion} onChange={(e) => updateForm("direccion", e.target.value)} />
              </div>
              <div>
                <label className="text-sm font-medium">Comuna *</label>
                <input className="mt-1 w-full rounded-md border p-2 text-sm" value={form.comuna} onChange={(e) => updateForm("comuna", e.target.value)} />
              </div>
              <div>
                <label className="text-sm font-medium">Región *</label>
                <select className="mt-1 w-full rounded-md border p-2 text-sm" value={form.region} onChange={(e) => updateForm("region", e.target.value)}>
                  <option value="">Seleccionar...</option>
                  {REGIONES_CHILE.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium">Teléfono</label>
                <input className="mt-1 w-full rounded-md border p-2 text-sm" value={form.telefono} onChange={(e) => updateForm("telefono", e.target.value)} />
              </div>
              <div>
                <label className="text-sm font-medium">Email *</label>
                <input className="mt-1 w-full rounded-md border p-2 text-sm" type="email" value={form.email} onChange={(e) => updateForm("email", e.target.value)} />
              </div>
            </div>

            <h3 className="mt-6 font-medium text-[#1F4E79]">Representante Legal</h3>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="text-sm font-medium">Nombre *</label>
                <input className="mt-1 w-full rounded-md border p-2 text-sm" value={form.representanteNombre} onChange={(e) => updateForm("representanteNombre", e.target.value)} />
              </div>
              <div>
                <label className="text-sm font-medium">RUT *</label>
                <input className="mt-1 w-full rounded-md border p-2 text-sm" value={form.representanteRut} onChange={(e) => updateForm("representanteRut", e.target.value)} placeholder="12.345.678-9" />
              </div>
              <div>
                <label className="text-sm font-medium">Cargo</label>
                <input className="mt-1 w-full rounded-md border p-2 text-sm" value={form.representanteCargo} onChange={(e) => updateForm("representanteCargo", e.target.value)} />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tab: Laboral */}
      {tab === "laboral" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Briefcase className="h-5 w-5 text-[#1F4E79]" />
              Configuración Laboral
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-sm font-medium">Mutualidad</label>
                <select className="mt-1 w-full rounded-md border p-2 text-sm" value={form.mutualidad} onChange={(e) => updateForm("mutualidad", e.target.value)}>
                  <option value="ACHS">ACHS</option>
                  <option value="IST">IST</option>
                  <option value="MUTUAL_CCHC">Mutual de Seguridad CChC</option>
                  <option value="ISL">ISL (Instituto de Seguridad Laboral)</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium">Tasa Mutual (%)</label>
                <input className="mt-1 w-full rounded-md border p-2 text-sm" type="number" step="0.01" min="0.95" max="3.4" value={(form.tasaMutual * 100).toFixed(2)} onChange={(e) => updateForm("tasaMutual", Number(e.target.value) / 100)} />
                <p className="mt-1 text-xs text-gray-400">La tasa base es 0,95%. Puede ser mayor según el riesgo de tu actividad.</p>
              </div>
            </div>

            <div>
              <label className="text-sm font-medium">Sistema de Gratificación</label>
              <div className="mt-2 space-y-3">
                <label className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${form.sistemaGratificacion === "ART50" ? "border-[#1F4E79] bg-blue-50" : ""}`}>
                  <input type="radio" name="gratificacion" checked={form.sistemaGratificacion === "ART50"} onChange={() => updateForm("sistemaGratificacion", "ART50")} className="mt-1" />
                  <div>
                    <p className="font-medium text-sm">Artículo 50 — Pagar 25% del sueldo con tope</p>
                    <p className="text-xs text-gray-500">Lo más común en PYMEs. Paga el 25% de la remuneración mensual con tope de 4,75 ingresos mínimos mensuales.</p>
                  </div>
                </label>
                <label className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${form.sistemaGratificacion === "ART47" ? "border-[#1F4E79] bg-blue-50" : ""}`}>
                  <input type="radio" name="gratificacion" checked={form.sistemaGratificacion === "ART47"} onChange={() => updateForm("sistemaGratificacion", "ART47")} className="mt-1" />
                  <div>
                    <p className="font-medium text-sm">Artículo 47 — Pagar 30% de las utilidades</p>
                    <p className="text-xs text-gray-500">Se reparte el 30% de las utilidades líquidas entre todos los trabajadores.</p>
                  </div>
                </label>
              </div>
            </div>

            <div className="rounded-lg bg-yellow-50 p-3 text-sm text-yellow-800">
              <strong>Jornada laboral:</strong> Desde el 26 de abril de 2026, el máximo legal será de 42 horas semanales. La jornada de cada trabajador se configura en su contrato individual.
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tab: Personalización */}
      {tab === "personal" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Palette className="h-5 w-5 text-[#1F4E79]" />
              Personalización
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <label className="text-sm font-medium">Logo de la Empresa</label>
              <p className="text-xs text-gray-400 mb-2">Se usará en PDFs de contratos, liquidaciones y finiquitos. Máximo 500KB, JPG o PNG.</p>
              <div className="flex items-center gap-4">
                {empresa?.logoUrl && (
                  <img src={empresa.logoUrl} alt="Logo" className="h-16 w-16 rounded-lg border object-contain" />
                )}
                <label className="cursor-pointer rounded-md border border-dashed border-gray-300 px-4 py-2 text-sm text-gray-500 hover:border-[#1F4E79] hover:text-[#1F4E79]">
                  {empresa?.logoUrl ? "Cambiar logo" : "Subir logo"}
                  <input type="file" accept="image/jpeg,image/png" className="hidden" onChange={handleLogoUpload} />
                </label>
              </div>
            </div>

            <div>
              <label className="text-sm font-medium">Color Principal</label>
              <p className="text-xs text-gray-400 mb-2">Se usa en el portal del trabajador y documentos.</p>
              <div className="flex items-center gap-3">
                <input type="color" value={form.colorPrincipal} onChange={(e) => updateForm("colorPrincipal", e.target.value)} className="h-10 w-14 cursor-pointer rounded border" />
                <input className="w-28 rounded-md border p-2 text-sm" value={form.colorPrincipal} onChange={(e) => updateForm("colorPrincipal", e.target.value)} />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tab: Usuarios */}
      {tab === "usuarios" && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Users className="h-5 w-5 text-[#1F4E79]" />
                Usuarios con Acceso
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-xs text-gray-500 uppercase">
                      <th className="px-3 py-2">Email</th>
                      <th className="px-3 py-2">Nombre</th>
                      <th className="px-3 py-2">Rol</th>
                      <th className="px-3 py-2 text-center">Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {usuarios.map((u) => (
                      <tr key={u.id} className="border-b hover:bg-gray-50">
                        <td className="px-3 py-2">{u.email}</td>
                        <td className="px-3 py-2 font-medium">{u.nombre}</td>
                        <td className="px-3 py-2">
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                            u.role === "OWNER" ? "bg-purple-100 text-purple-700" :
                            u.role === "ADMIN" ? "bg-blue-100 text-blue-700" :
                            "bg-gray-100 text-gray-700"
                          }`}>
                            {u.role === "OWNER" ? "Dueño" : u.role === "ADMIN" ? "Admin" : "Trabajador"}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-center">
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${u.activo ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                            {u.activo ? "Activo" : "Inactivo"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <UserPlus className="h-5 w-5 text-[#1F4E79]" />
                Invitar Usuario
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="text-sm font-medium">Email</label>
                  <input className="mt-1 w-full rounded-md border p-2 text-sm" type="email" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} placeholder="usuario@empresa.cl" />
                </div>
                <div>
                  <label className="text-sm font-medium">Nombre</label>
                  <input className="mt-1 w-full rounded-md border p-2 text-sm" value={inviteNombre} onChange={(e) => setInviteNombre(e.target.value)} />
                </div>
                <div>
                  <label className="text-sm font-medium">Rol</label>
                  <select className="mt-1 w-full rounded-md border p-2 text-sm" value={inviteRole} onChange={(e) => setInviteRole(e.target.value as "ADMIN" | "WORKER")}>
                    <option value="ADMIN">Admin — Gestiona todo</option>
                    <option value="WORKER">Trabajador — Solo ve sus datos</option>
                  </select>
                </div>
              </div>
              <Button className="bg-[#1F4E79]" onClick={handleInvite} disabled={inviting || !inviteEmail || !inviteNombre}>
                {inviting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <UserPlus className="mr-2 h-4 w-4" />}
                Invitar
              </Button>
              {inviteResult && (
                <div className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
                  <CheckCircle className="mr-1 inline h-4 w-4" />
                  {inviteResult}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
