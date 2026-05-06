# Snip.ly — Scalable URL Shortener System

A production-ready URL shortener with real-time analytics, in-memory caching for <150ms redirects, and a full-featured React dashboard.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/url-shortener run dev` — run the frontend (port 21875)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Wouter routing, TanStack Query, shadcn/ui, Recharts
- API: Express 5 + OpenAPI-first (Orval codegen)
- DB: PostgreSQL + Drizzle ORM (tables: `short_urls`, `click_events`)
- Caching: In-memory LRU Map (10k entries) for redirect hot path
- ID generation: nanoid v5
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — API contract (source of truth)
- `lib/api-client-react/src/generated/` — React Query hooks (generated)
- `lib/api-zod/src/generated/api.ts` — Zod validation schemas (generated)
- `lib/db/src/schema/shortUrls.ts` — short_urls table
- `lib/db/src/schema/clickEvents.ts` — click_events table
- `artifacts/api-server/src/routes/urls.ts` — URL CRUD + analytics routes
- `artifacts/api-server/src/routes/redirect.ts` — high-performance `/r/:shortCode` redirect
- `artifacts/api-server/src/lib/cache.ts` — in-memory LRU cache
- `artifacts/url-shortener/src/` — React frontend (pages: Home, Analytics, Stats)

## Architecture decisions

- Redirect route `/r/:shortCode` is served by the API server (not frontend), giving server-side 302 redirects with sub-millisecond cache hits
- Click recording is fire-and-forget (non-blocking) to keep redirect latency below 150ms
- Clicks counter is incremented atomically via `UPDATE ... SET clicks = clicks + 1` to handle concurrency
- `api-zod/src/index.ts` is patched post-codegen to only export `./generated/api` (TypeScript interfaces and Zod schemas share names — only Zod schemas needed server-side)
- The `/r` path is registered in the API server's `artifact.toml` alongside `/api` so the proxy forwards redirect traffic

## Product

- Shorten any URL with optional custom alias
- One-click copy of the generated short URL
- Per-link analytics: total clicks, daily chart (Recharts), recent click log with timestamps/UA/referrer
- System dashboard: total URLs, total clicks, clicks last 24h/7d, top links leaderboard
- Seeded with 3 example links on first run

## Gotchas

- Always run codegen after editing `openapi.yaml` — the `index.ts` fix is baked into the codegen script
- Dates from Drizzle are `Date` objects — serialize to `.toISOString()` before Zod parsing
- The redirect endpoint is at `/r/:shortCode` (not `/:shortCode`) because root-level routing is owned by the frontend SPA
- nanoid v5 is ESM-only; api-server uses `"type": "module"` so this works fine

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
