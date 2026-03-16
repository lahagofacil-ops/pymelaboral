# PymeLaboral

SaaS multi-tenant para gestión laboral de PYMEs chilenas. Cumplimiento del Código del Trabajo sin necesitar RRHH.

## Stack
- **Frontend**: Next.js 16 (App Router) + TypeScript + Tailwind CSS v4 + shadcn/ui
- **Backend**: Next.js API Routes (monorepo)
- **Database**: PostgreSQL via Prisma 7 ORM (Neon)
- **Auth**: NextAuth v5 (Credentials + JWT)
- **IA**: Claude Haiku (@anthropic-ai/sdk) — asistente laboral
- **Email**: Resend — emails inteligentes
- **PDF**: jsPDF — liquidaciones, contratos, finiquitos, RIOHS

## Comandos
```bash
npm run dev          # Dev server en http://localhost:3000
npm run build        # Build de produccion
npm test             # Tests con Vitest
npm run db:push      # Push schema a BD
npm run db:seed-demo # Seed demo (Ferreteria El Tornillo)
```

## Arquitectura
- `src/app/(auth)/` — Rutas publicas (login, registro)
- `src/app/(dashboard)/` — Rutas protegidas con sidebar
- `src/app/api/` — 40+ API Routes
- `src/lib/chat/` — Chat IA (system prompt, contexto, proactivo)
- `src/lib/email/` — Emails (send, templates, scheduler)
- `src/lib/legal/` — Motor de calculo legal chileno
- `src/lib/pdf/` — Generadores PDF
- `src/components/chat/` — Widget chat flotante
- `src/components/ui/` — shadcn/ui components
- `prisma/schema.prisma` — Schema de BD

## Roles
- SUPER_ADMIN: Ve todo, administra plataforma
- SUPERVISOR: Ve empresas asignadas
- OWNER: Dueno de PYME, ve solo su empresa
- ADMIN: Admin delegado de empresa
- WORKER: Trabajador, ve solo sus datos (portal)

## Multi-tenant
- Cada query filtra por `empresaId` del usuario autenticado
- WORKER solo ve sus propios datos (trabajadorId filter)

## Colores
- Primario: #1F4E79 (azul oscuro)
- Secundario: #0F6E56 (teal)
- Solo light mode

## Usuarios demo (seed)
- OWNER: roberto@eltornillo.cl / Tornillo2026!
- ADMIN: admin@eltornillo.cl / Admin2026!
- WORKER: claudia@eltornillo.cl / Worker2026!

## Convenciones
- async/await siempre (nunca callbacks)
- API responses: `{ success: boolean, data?: T, error?: string }`
- Variables de entorno en .env / .env.local
- TypeScript estricto, const/let nunca var

## Estado del proyecto
- Sprints 0-5 completados
- 40+ rutas API, 32+ tests, build limpio
- Modulos: Auth, Trabajadores, Contratos, Liquidaciones, Cotizaciones, Asistencia, Vacaciones, Finiquitos, Ley Karin, Compliance, Documentos, Config Empresa, Portal Trabajador, Chat IA, Emails Inteligentes, Planes
