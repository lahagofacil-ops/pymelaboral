import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import prisma from "@/lib/db";
import type { UserRole } from "@/lib/types";

// Type augmentations are in src/types/next-auth.d.ts

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
  },
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Contraseña", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const email = credentials.email as string;
        const password = credentials.password as string;

        const user = await prisma.user.findUnique({
          where: { email },
          include: { empresa: true },
        });

        if (!user || !user.activo) {
          return null;
        }

        const passwordMatch = await bcrypt.compare(password, user.passwordHash);

        if (!passwordMatch) {
          return null;
        }

        // Update lastLoginAt
        await prisma.user.update({
          where: { id: user.id },
          data: { lastLoginAt: new Date() },
        });

        return {
          id: user.id,
          email: user.email,
          nombre: user.nombre,
          role: user.role as UserRole,
          empresaId: user.empresaId,
          empresaNombre: user.empresa?.razonSocial ?? null,
          trabajadorId: user.trabajadorId ?? null,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id as string;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const u = user as any;
        token.role = u.role;
        token.empresaId = u.empresaId;
        token.nombre = u.nombre;
        token.empresaNombre = u.empresaNombre;
        token.trabajadorId = u.trabajadorId;
      }
      return token;
    },
    async session({ session, token }) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const s = session as any;
      const t = token as Record<string, unknown>;
      s.user.id = t.id as string;
      s.user.role = t.role as string;
      s.user.empresaId = t.empresaId as string | null;
      s.user.nombre = t.nombre as string;
      s.user.empresaNombre = t.empresaNombre as string | null;
      s.user.trabajadorId = t.trabajadorId as string | null;
      return session;
    },
  },
});
