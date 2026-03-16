# PymeLaboral

Plataforma SaaS multi-tenant para gestionar el cumplimiento laboral de PYMEs chilenas. Automatiza contratos, liquidaciones, cotizaciones previsionales, vacaciones, Ley Karin y mas.

## Stack Tecnologico

- **Frontend**: Next.js 16 + React 19 + Tailwind v4 + shadcn/ui
- **Backend**: Next.js API Routes + Prisma 7
- **Base de datos**: PostgreSQL (Neon)
- **Auth**: NextAuth v5 (JWT + Credentials)
- **IA**: Claude Haiku (Anthropic SDK) - asistente laboral chileno
- **Email**: Resend - emails inteligentes (urgentes, resumen, recordatorio)
- **PDF**: jsPDF (liquidaciones, contratos, finiquitos, RIOHS)

## Instalacion

```bash
git clone <repo>
cd pymelaboral
npm install
```

## Variables de Entorno

Crear archivo `.env` con:

```env
# Base de datos (Neon)
DATABASE_URL="postgresql://..."

# Auth
NEXTAUTH_SECRET="secret-random-largo"
NEXTAUTH_URL="http://localhost:3000"

# Anthropic (Chat IA)
ANTHROPIC_API_KEY="sk-ant-..."

# Email (Resend)
RESEND_API_KEY="re_..."
EMAIL_FROM="PymeLaboral <onboarding@resend.dev>"

# Cron
CRON_SECRET="secret-cron-random"

# App
NEXT_PUBLIC_APP_NAME="PymeLaboral"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

## Comandos

```bash
# Desarrollo
npm run dev

# Build produccion
npm run build

# Tests
npm test

# Push schema a BD
npx prisma db push

# Generar Prisma Client
npx prisma generate

# Seed demo (Ferreteria El Tornillo Ltda.)
npm run db:seed-demo
```

## Seed Demo

Ejecuta `npm run db:seed-demo` para crear datos de demostracion:

- **Empresa**: Ferreteria El Tornillo Ltda. (RUT 76.543.210-9)
- **8 trabajadores** con perfiles variados
- **3 meses** de liquidaciones, asistencia, cotizaciones
- **Usuarios de prueba**:
  - OWNER: roberto@eltornillo.cl / Tornillo2026!
  - ADMIN: admin@eltornillo.cl / Admin2026!
  - WORKER: claudia@eltornillo.cl / Worker2026!

## Estructura del Proyecto

```
src/
  app/
    (dashboard)/          # Paginas protegidas
      dashboard/          # Dashboard admin + worker
      trabajadores/       # CRUD trabajadores
      contratos/          # Gestion de contratos
      liquidaciones/      # Liquidaciones + libro
      cotizaciones/       # Previred + CSV
      asistencia/         # Control de jornada
      vacaciones/         # Vacaciones + permisos
      finiquitos/         # Simulador + PDF
      ley-karin/          # Protocolo + denuncias
      compliance/         # Semaforo legal
      documentos/         # RIOHS + documentos
      configuracion/      # Config empresa
      planes/             # Planes y precios
    api/                  # API Routes (40+ rutas)
      chat/               # Chat IA
      cron/emails/        # Cron de emails
      dashboard/          # Stats + alertas
    login/                # Auth
    registro/             # Registro
    denuncia/             # Canal denuncia (publico)
  components/
    chat/                 # Widget chat IA flotante
    layout/               # Sidebar, Header, Breadcrumbs
    ui/                   # shadcn/ui components
  lib/
    chat/                 # System prompt, contexto, proactivo
    email/                # Send, templates, scheduler
    legal/                # Motor de calculo legal
    pdf/                  # Generadores PDF
```

## Roles de Usuario

| Rol | Acceso |
|-----|--------|
| SUPER_ADMIN | Todo + gestion multi-empresa |
| SUPERVISOR | Todo en empresas asignadas |
| OWNER | Todo en su empresa |
| ADMIN | Gestion operativa |
| WORKER | Solo sus datos (portal trabajador) |

## Cron de Emails

Para activar los emails automaticos, configurar un cron job que llame:

```
GET /api/cron/emails?secret=TU_CRON_SECRET
```

Frecuencia recomendada: cada 6 horas.
