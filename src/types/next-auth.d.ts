import type { UserRole } from "@/lib/types";

declare module "next-auth" {
  interface User {
    role: UserRole;
    empresaId: string | null;
    nombre: string;
    empresaNombre: string | null;
    trabajadorId: string | null;
  }

  interface Session {
    user: {
      id: string;
      email: string;
      nombre: string;
      role: UserRole;
      empresaId: string | null;
      empresaNombre: string | null;
      trabajadorId: string | null;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: UserRole;
    empresaId: string | null;
    nombre: string;
    empresaNombre: string | null;
    trabajadorId: string | null;
  }
}
