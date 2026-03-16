import {
  LayoutDashboard,
  Users,
  FileText,
  DollarSign,
  Building2,
  CalendarDays,
  Umbrella,
  FileX,
  ShieldAlert,
  ShieldCheck,
  FolderOpen,
  Settings,
  CreditCard,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { UserRole } from "@/lib/types";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  roles: UserRole[];
  badgeKey?: string; // key for notification badge count
}

const ALL_MANAGEMENT: UserRole[] = ["SUPER_ADMIN", "SUPERVISOR", "OWNER", "ADMIN"];
const ALL_ROLES: UserRole[] = ["SUPER_ADMIN", "SUPERVISOR", "OWNER", "ADMIN", "WORKER"];
const OWNER_ADMIN: UserRole[] = ["SUPER_ADMIN", "SUPERVISOR", "OWNER", "ADMIN"];

export const navItems: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ALL_ROLES },
  { href: "/trabajadores", label: "Trabajadores", icon: Users, roles: ALL_MANAGEMENT },
  { href: "/contratos", label: "Contratos", icon: FileText, roles: ALL_ROLES },
  { href: "/liquidaciones", label: "Liquidaciones", icon: DollarSign, roles: ALL_ROLES },
  { href: "/cotizaciones", label: "Cotizaciones", icon: Building2, roles: ALL_MANAGEMENT, badgeKey: "cotizaciones" },
  { href: "/asistencia", label: "Asistencia", icon: CalendarDays, roles: ALL_ROLES },
  { href: "/vacaciones", label: "Vacaciones", icon: Umbrella, roles: ALL_ROLES, badgeKey: "vacaciones" },
  { href: "/finiquitos", label: "Finiquitos", icon: FileX, roles: ALL_MANAGEMENT },
  { href: "/ley-karin", label: "Ley Karin", icon: ShieldAlert, roles: ALL_MANAGEMENT, badgeKey: "denuncias" },
  { href: "/compliance", label: "Compliance", icon: ShieldCheck, roles: ALL_MANAGEMENT },
  { href: "/documentos", label: "Documentos", icon: FolderOpen, roles: ALL_MANAGEMENT },
  { href: "/configuracion", label: "Configuración", icon: Settings, roles: OWNER_ADMIN },
  { href: "/planes", label: "Planes", icon: CreditCard, roles: OWNER_ADMIN },
];

export function getNavItemsForRole(role: UserRole): NavItem[] {
  return navItems.filter((item) => item.roles.includes(role));
}
