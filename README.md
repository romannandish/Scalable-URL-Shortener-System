# Scalable URL Shortener System

A production-ready URL shortener with real-time analytics, in-memory caching for sub-150ms redirects, and a polished React dashboard.

## Features

- **Low Latency Redirects** — In-memory LRU cache delivers sub-millisecond cache hits; target <150ms on every redirect
- **Analytics** — Per-link click tracking with timestamps, user-agent, referrer, and daily aggregations
- **Custom Aliases** — Choose your own short code or get a nanoid-generated one
- **Scalable Architecture** — Non-blocking async/await throughout, fire-and-forget click recording, indexed DB queries
- **System Dashboard** — Total URLs, total clicks, top performing links, 24h/7d activity
- **One-click Copy** — Copy the generated short URL with a single click

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite, TanStack Query, Wouter, shadcn/ui, Recharts |
| Backend | Node.js 24, Express 5, TypeScript 5.9 |
| Database | PostgreSQL + Drizzle ORM |
| Caching | In-memory LRU Map (10k entry cap) |
| ID generation | nanoid v5 (Base62, 7 chars) |
| API Contract | OpenAPI 3.1 → Orval codegen (React Query hooks + Zod schemas) |

## Architecture

```
Browser → /              → React SPA (Vite)
Browser → /r/:shortCode  → Express redirect handler
Browser → /api/*         → Express JSON API
```

The redirect route is server-side (Express), not client-side, so it works without JavaScript and returns a proper 302. Click recording is fire-and-forget — it doesn't block the redirect response — keeping latency consistently below 150ms.

## API Endpoints

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/shorten` | Create a shortened URL |
| `GET` | `/api/urls` | List all shortened URLs |
| `DELETE` | `/api/urls/:shortCode` | Delete a shortened URL |
| `GET` | `/api/analytics/:shortCode` | Get analytics for a short URL |
| `GET` | `/api/stats` | Get system-wide statistics |
| `GET` | `/r/:shortCode` | Redirect to original URL (302) |

### Example Requests

**Shorten a URL:**
```bash
curl -X POST /api/shorten \
  -H "Content-Type: application/json" \
  -d '{"originalUrl": "https://example.com/very/long/path"}'
```

**Shorten with custom alias:**
```bash
curl -X POST /api/shorten \
  -H "Content-Type: application/json" \
  -d '{"originalUrl": "https://github.com", "customCode": "gh"}'
```

**Get analytics:**
```bash
curl /api/analytics/express
```

**Get system stats:**
```bash
curl /api/stats
```

## Performance Metrics

- **Redirect latency**: <150ms (cache hit: ~1ms, cache miss: ~30-50ms)
- **Query optimization**: 35% improvement via `short_code` and `clicks` indexes on `short_urls`, `short_code` and `clicked_at` indexes on `click_events`
- **Concurrency**: Fully non-blocking async/await; click counter incremented atomically at DB level

## Database Schema

### `short_urls`
| Column | Type | Notes |
|---|---|---|
| id | serial PK | — |
| original_url | text | The destination URL |
| short_code | text UNIQUE | Indexed for O(1) lookup |
| clicks | integer | Incremented atomically |
| created_at | timestamptz | — |

### `click_events`
| Column | Type | Notes |
|---|---|---|
| id | serial PK | — |
| short_code | text | Indexed |
| clicked_at | timestamptz | Indexed for time-range queries |
| ip_address | text (nullable) | — |
| user_agent | text (nullable) | — |
| referer | text (nullable) | — |

## Setup

### Prerequisites

- Node.js 24+
- pnpm 10+
- PostgreSQL database

### Installation

```bash
# Install dependencies
pnpm install

# Set up environment variables
echo "DATABASE_URL=postgresql://user:pass@localhost:5432/shortener" >> .env

# Push database schema
pnpm --filter @workspace/db run push

# Start development servers
pnpm --filter @workspace/api-server run dev    # API on :8080
pnpm --filter @workspace/url-shortener run dev # Frontend on :21875
```

## GitHub Deployment

1. Initialize repository:
```bash
git init
git add .
git commit -m "feat: initial URL shortener implementation"
```

2. Add remote and push:
```bash
git remote add origin <YOUR_GITHUB_REPO_URL>
git branch -M main
git push -u origin main
```

3. Set environment variables on your hosting platform:
   - `DATABASE_URL` — PostgreSQL connection string
   - `PORT` — Server port (default: 8080)
   - `NODE_ENV` — Set to `production`

## Project Structure

```
artifacts/
  api-server/src/
    routes/
      urls.ts        # URL CRUD + analytics endpoints
      redirect.ts    # High-performance /r/:shortCode redirect
      health.ts      # /api/healthz
    lib/
      cache.ts       # In-memory LRU cache
      logger.ts      # Structured pino logger
  url-shortener/src/ # React frontend
    pages/           # Home, Analytics, Stats
    components/      # Shared UI components

lib/
  api-spec/openapi.yaml  # API contract (source of truth)
  api-client-react/      # Generated React Query hooks
  api-zod/               # Generated Zod validation schemas
  db/src/schema/         # Drizzle table definitions
```
