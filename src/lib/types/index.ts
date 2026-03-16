export type UserRole =
  | "SUPER_ADMIN"
  | "SUPERVISOR"
  | "OWNER"
  | "ADMIN"
  | "WORKER";

export interface SessionUser {
  id: string;
  email: string;
  nombre: string;
  role: UserRole;
  empresaId: string | null;
  empresaNombre: string | null;
  trabajadorId: string | null;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface DashboardStats {
  trabajadoresActivos: number;
  costoNominaMes: number;
  cotizacionesPendientes: number;
  contratosVigentes: number;
}

export interface DashboardAlert {
  title: string;
  description: string;
  level: "urgente" | "importante" | "info";
  action?: string;
  href?: string;
}
