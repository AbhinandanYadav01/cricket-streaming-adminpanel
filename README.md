# CricWave Admin Panel

Single project that contains:

- Express backend API
- Next.js admin UI (served behind `/admin` via a proxy)
- Prisma schema + seed scripts

## Requirements

- Node.js 18+
- PostgreSQL

## Setup (local)

```bash
copy .env.server.example .env
copy .env.example .env.local
npm install
npm run prisma:generate
npm run prisma:push
npm run prisma:seed
npm run dev
```

Open:

- Admin UI: `http://localhost:4000/admin/login`
- API health: `http://localhost:4000/api/health`

Seeded admin account:

- `admin@cricwave.com`
- `admin123`

## Ports (development)

- `4000` Express API + admin proxy entry point
- `3001` Next.js dev server (internal, proxied)

## CORS

For production, set `CORS_ORIGINS` (comma-separated) in `.env`:

```env
CORS_ORIGINS="https://your-frontend.example,https://your-admin.example"
```

## Live Scores (CricAPI / CricketData)

To show real live scores, set `CRICAPI_API_KEY` in `.env` (server env) and use:

- `GET /api/live-scores`
