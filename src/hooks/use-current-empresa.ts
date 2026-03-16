"use client";

import { useSession } from "next-auth/react";

export function useCurrentEmpresa() {
  const { data: session, status } = useSession();

  return {
    empresaId: session?.user?.empresaId ?? null,
    empresaNombre: session?.user?.empresaNombre ?? null,
    isLoading: status === "loading",
  };
}
