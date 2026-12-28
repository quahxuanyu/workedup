# WorkedUp

Phone-first workout tracker PWA. Users build workout templates (exercises → sets with target reps/weight), start a session from a template, tick off each set as they do it, and finish or end early. Finished sessions are kept as history. Built for the owner's own gym use and as a portfolio piece, so code quality, clear architecture and a readable git history matter.

Full requirements, scope and plan: `docs/proposal.md` (FR1–FR14, NFR1–NFR9). Read the relevant section before building a feature.

## Stack

- React 19 + TypeScript (strict) + Vite, Tailwind CSS v4 (`@tailwindcss/vite`, config in `src/index.css` via `@theme`)
- Supabase: Postgres, Auth (email/password), auto-generated REST API, Row Level Security
- Planned, add when the feature needs it: React Router, TanStack Query (server state), Zustand persisted to IndexedDB (live session + offline write queue), vite-plugin-pwa, Vitest + React Testing Library, Playwright
- Hosting: Vercel (frontend), Supabase cloud (one production project)
- Lint: oxlint (`npm run lint`)

## Commands

```bash
npm run dev            # dev server on :5173 (add -- --host to test on a phone on the same Wi-Fi)
npm run build          # tsc -b && vite build; must pass before committing
npm run lint
supabase start         # local Postgres + Auth + Studio in Docker
supabase db reset      # rebuild local DB from migrations + seed
supabase migration new <name>
supabase gen types typescript --local > src/lib/database.types.ts
supabase test db       # SQL tests in supabase/tests (also: npm run test:db)
supabase db push --remote       # apply migrations to the cloud project (release step only; without --remote it targets local)
supabase seed buckets  # upload supabase/exercise-images to local Storage (--remote for cloud, release step only)
```

## Environments

- Local dev uses the **local** Supabase stack (`.env.local` → `http://127.0.0.1:54321`). Local data is throwaway; seed it with `supabase/seed.sql`.
- There is only **one** cloud Supabase project (production; the free plan allows 2 active projects). Vercel env vars point to it. Never point local dev at production.
- Env vars: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (see `.env.example`). Only the anon key may reach the client; never use or commit the service-role key.

## Data model (source of truth: `supabase/migrations/`)

Plan side: `exercises`, `workout_templates` → `template_exercises` (ordered by `position`) → `template_sets`.
History side: `workout_sessions` → `session_sets`. `profiles` (1:1 with `auth.users`, created by trigger).

Key decisions, do not undo without asking:
- **Templates and sessions are separate.** `start_session(p_template_id)` (Postgres function, call via `supabase.rpc`) copies a template into a session, snapshotting names and targets. Editing or deleting a template must never change history.
- **Tick-only sets.** A set is done when `session_sets.completed_at` is not null. There are no actual reps/weight columns; logging actuals is explicitly out of MVP scope.
- **One in-progress session per user**, enforced by a partial unique index.
- **RLS on every table.** Tables with `user_id` use `user_id = (select auth.uid())`; child tables check ownership through their parent. Any new table needs RLS policies in the same migration.
- **IDs are UUIDs** so the client can create rows offline.
- **Exercises are one shared, read-only catalogue.** No `user_id`; RLS lets any logged-in user read and nobody write. The owner adds them in the Supabase dashboard. Pictures are in the public `exercise-images` Storage bucket (`image_path`), and Creative Commons ones need an `image_credit`.
- **Weights are always stored in kg.** Convert only when showing or saving a typed weight (`src/lib/weight.ts`). Never assume a unit while the profile is still loading.
- Exercises used in a template can't be deleted (`on delete restrict`); history keeps `exercise_name_snapshot`.

## Conventions

- Schema changes only through new migration files; never edit an applied migration. Regenerate types after each one.
- One branch per issue/feature, e.g. `feat/fr8-tick-set`, `fix/...`. Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`).
- Mobile-first UI: design for 360–430 px first; tap targets ≥ 44 px (tick buttons ≥ 48 px); dark theme (`bg-zinc-950`), accent `--color-brand`.
- Optimistic UI for ticks: the screen never waits on the network.
- Keep components small; feature code under `src/features/<feature>/`, shared code in `src/components/` and `src/lib/`.
- Record notable design decisions as ADRs in `docs/adr/NNN-title.md`.

## Working with the owner

- The owner is a CS student learning full-stack. Explain non-obvious choices briefly (why, not just what) so they can defend the code in interviews.
- Make changes on a branch; the owner reviews, runs the app and commits/pushes. Don't push to `main` or run `supabase db push` unless asked.
- Before calling a feature done: `npm run build` and `npm run lint` pass, and it works at phone width.

## Status

Week 1 (foundations), as of 21 Dec 2026:
- [x] Requirements and proposal (`docs/proposal.md`)
- [x] ERD (`docs/diagrams/workedup-erd.drawio`)
- [x] Initial migration with RLS and `start_session`
- [x] Vite + React + TS + Tailwind scaffold, README, MIT licence
- [x] Supabase CLI + local stack; typed supabase-js client in `src/lib/supabase.ts`
- [x] `supabase/seed.sql`: confirmed test user (`dev@dev` / `abc123`), 2 templates (exercises come from the migrations)
- [x] Vercel deploy (`workedup.vercel.app`) + cloud Supabase project `workedup-sg` (Singapore)
- [x] GitHub Actions CI: lint, type-check, build on every push and PR
- [x] Email/password auth (FR1); profile row created on sign-up (FR2, kg/lb editing still to do)
- [x] App shell: React Router, protected routes, bottom tabs / sidebar, TanStack Query
- [ ] RLS test (user B can't read or change user A's rows), run in CI
- [x] Fix: deleting a user failed when their exercises were used in a template (exercises no longer belong to users)
- [ ] Figma wireframes
- [ ] ADRs 001–005 (see "Key design decisions" in the proposal)
