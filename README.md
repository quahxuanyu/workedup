# WorkedUp

**Plan it. Tick it.**

WorkedUp is a mobile-first web app for planning and logging gym workouts. Build custom routines with exercises, sets, reps and weights, then start a session and tick off each set as you go. It works offline at the gym and syncs when you're back online. Every finished workout is saved to your history.

> Status: early development (Week 1 — foundations).

## Features (MVP)

- Email sign-up and login
- Exercise library (weighted, bodyweight, timed)
- Custom workout templates with ordered exercises and per-set targets
- Live workout: tick off each set, add or skip sets, finish or end early
- Workout history with per-session detail
- Installable PWA with offline logging

## Tech stack

| Layer | Choice |
| --- | --- |
| Frontend | React, TypeScript, Vite |
| Styling | Tailwind CSS |
| Backend | Supabase (Postgres, Auth, auto-generated REST API) |
| Authorisation | Postgres Row Level Security |
| Hosting | Vercel |

## Architecture and data model

- Database schema: [`supabase/migrations/`](supabase/migrations/)
- Entity-relationship diagram: [`docs/diagrams/workedup-erd.drawio`](docs/diagrams/workedup-erd.drawio) (open with [diagrams.net](https://app.diagrams.net))
- Design decisions: [`docs/adr/`](docs/adr/)

Key design choices:

- **Templates and sessions are separate.** Starting a workout copies the template into a session, so editing or deleting a template never changes past workouts.
- **Security lives in the database.** Every table has Row Level Security, so users can only read and write their own rows.
- **No custom backend.** The client talks directly to Supabase; a single Postgres function (`start_session`) copies a template into a session in one transaction.

## Getting started

### Prerequisites

- Node.js 20+
- [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started) and Docker (for the local database)

### Run locally

```bash
npm install
cp .env.example .env.local   # then fill in the values
supabase start               # local Postgres + Auth (first run downloads images)
supabase db reset            # applies migrations
npm run dev
```

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Type-check and build for production |
| `npm run preview` | Preview the production build |
| `npm run lint` | Lint with oxlint |

## Project structure

```
src/                  React app
supabase/migrations/  versioned SQL: tables, RLS, functions
docs/diagrams/        ERD and architecture diagrams
docs/adr/             architecture decision records
```

## License

[MIT](LICENSE) © 2026 Quah Xuanyu
