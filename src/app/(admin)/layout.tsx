"use client";
import { Providers } from "@/components/providers";
import Link from "next/link";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Providers>
      <div className="min-h-screen bg-gray-50">
        <header className="border-b bg-white px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link href="/admin" className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1F4E79] text-sm font-bold text-white">PL</div>
                <span className="text-lg font-bold text-[#1F4E79]">Panel Admin</span>
              </Link>
            </div>
            <Link href="/dashboard" className="text-sm text-gray-500 hover:text-gray-700">Ir al Dashboard</Link>
          </div>
        </header>
        <main className="p-6">{children}</main>
      </div>
    </Providers>
  );
}
