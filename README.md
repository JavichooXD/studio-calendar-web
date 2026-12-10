# Studio Calendar

Panel editorial multi-canal en tiempo real para planificar, monitorear y sincronizar publicaciones en **YouTube**, **Facebook**, **Instagram** y **TikTok**, con visualización nativa en horario `America/Lima (-05:00)`.

## Stack

- **Framework:** Next.js 16 (App Router) + TypeScript
- **Estilos y UI:** Tailwind CSS v4 + Base UI / shadcn + Lucide + Sonner
- **Base de datos:** Neon Postgres + Drizzle ORM (`@neondatabase/serverless`)
- **Automatización:** Vercel Schedules (`/api/cron/sync`) + webhook `/api/events`

## Funcionalidades principales

- **Vistas Semana, Mes y Lista** en horario oficial `America/Lima (-05:00)` con reloj en vivo y línea indicadora de hora actual.
- **Transición automática en tiempo real:** los videos `SCHEDULED` cuyo `scheduledAt <= now` pasan automáticamente a `PUBLISHED` en la interfaz y se verifican periódicamente vía YouTube Data API v3 (`YOUTUBE_API_KEY` opcional).
- **Dock colapsable `Inbox TikTok`:** bandeja dedicada para borradores móviles (`INBOX_DRAFT`) con botón rápido de 1 clic `✓ Publicado`.
- **Control de cuotas:** seguimiento de cuota real consumida hoy en YouTube Data API v3, uso diario de Gemini TTS y estimado programado del rango visible.
- **Modo Dueño protegido por PIN (`DASHBOARD_PIN`):** las rutas locales y las mutaciones (`PATCH /api/publications/[id]`) requieren el PIN del propietario en sesión.

## Variables de entorno

Copia `.env.example` a `.env.local` y configura las variables requeridas:

```bash
cp .env.example .env.local
```

- `DATABASE_URL`: Cadena de conexión PostgreSQL (Neon).
- `STUDIO_WEBHOOK_SECRET`: Secreto compartido para autenticar `POST /api/events` mediante el header `x-studio-secret`.
- `CRON_SECRET`: Token Bearer para autenticar `GET /api/cron/sync`.
- `DASHBOARD_PIN`: PIN de acceso para desbloquear edición y rutas locales en el navegador.
- `YOUTUBE_API_KEY` *(opcional)*: Clave de solo lectura de YouTube Data API v3 para verificar estado público.

## Desarrollo local

```bash
npm install
npx drizzle-kit push
npx tsx src/db/seed.ts
npm run dev
```

## Verificación

```bash
npx tsc --noEmit
npm run lint
npm run build
```
