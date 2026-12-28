# WorkedUp: Project Proposal

Quah Xuanyu · 14 Dec 2026 (updated 15 Dec 2026)

> Exported from the planning doc. Changes made after the doc was written:
> - App named **WorkedUp**.
> - Sets are **tick-only**: no actual reps/weight are logged (deferred to "later").
> - `session_sets` also has `target_seconds`, so timed targets survive the template-to-session copy.
> - Exercises used in a template can't be deleted (`on delete restrict`).
> - Dev database runs **locally** via the Supabase CLI (Docker); only **one** cloud Supabase project (production), to stay within the free plan's 2 active projects.
> - The schema in `supabase/migrations/` is the source of truth if it differs from this document.

## Executive summary

This project builds a phone-first web app for planning workouts, logging each set live at the gym, and keeping a full history of completed sessions. It runs in a phone browser, installs to the home screen as a Progressive Web App (PWA), and also works on a laptop.

The project has two goals:

- **Personal use:** a tracker the author uses for every gym session, replacing notes apps and spreadsheets.
- **Portfolio:** a small, complete system that shows deliberate architecture, a sound relational data model, secure multi-user data access and a clean development workflow.

The proposed stack is React with TypeScript on the frontend, Supabase (Postgres, Auth, Row Level Security) as the backend, and Vercel for hosting. The minimum viable product (MVP) is planned for four weeks of part-time work. This proposal covers Week 1: requirements, data model, wireframes, project setup and a first deployment.

## Problem statement and objectives

Tracking a workout on a phone today means either a general notes app, which has no structure, or a commercial tracker, which is cluttered, often paywalled and not customisable. Neither lets the author plan routines exactly as they train, tick sets off quickly between lifts, and keep the data in a store they own.

**Objectives**

1. Let the user build custom workout templates: exercises, number of sets, target reps and an optional target weight.
2. Run a live workout from a template, ticking off each set as it is done.
3. Let the user finish the workout when every set is ticked, or end it early at any time.
4. Save every session to a cloud database tied to the user's account, viewable as history.
5. Work smoothly on a phone in the gym, including with weak or no signal.

**Success criteria**

| Criterion | Measure |
| --- | --- |
| Real use | The author logs every gym session in the app for two consecutive weeks |
| Speed | Ticking a set takes one tap; starting a workout takes two taps from the home screen |
| Reliability | No logged set is lost when the phone locks, the page reloads or signal drops |
| Security | A user can never read or change another user's data (enforced in the database) |
| Quality | Core logic covered by unit tests; one end-to-end test of the main flow passes in CI |
| Portfolio | Public repo with README, architecture diagram, ERD, design decisions and a live demo |

## Scope

The MVP covers the full loop of plan, train and review for a single user per account. Everything else is deferred until the MVP is used in real sessions.

| Area | In scope (MVP) | Out of scope (later) |
| --- | --- | --- |
| Accounts | Email sign-up and login, profile with kg/lb preference | Social login, account deletion flow |
| Exercises | Shared, read-only exercise catalogue with pictures (weighted, bodyweight, timed), managed by the owner in the database | Exercises created by users, videos |
| Templates | Create, edit, reorder, duplicate and delete workout templates | Programmes spanning several weeks, progression rules |
| Live workout | Start from template, tick sets, add or skip a set, finish or end early | Rest timer, supersets, empty ad-hoc workouts, logging actual reps and weight |
| History | List of past sessions, session detail view | Charts, personal records, volume stats, export |
| Platform | Responsive web app, installable PWA, offline logging with sync | Native iOS or Android apps, wearables |
| Users | One user's own data | Sharing workouts, friends, coaches |

A rule governs scope: no out-of-scope item is started until the MVP is deployed and in daily use.

## Requirements

Requirements are written as user stories, then broken into numbered functional (FR) and non-functional (NFR) requirements that tests and issues can refer to.

### User stories

1. As a user, I want to create an account so my workouts are saved and available on any device.
2. As a user, I want to build a workout template with exercises, sets, reps and weight so I can repeat a routine.
3. As a user, I want to start a workout from a template so I don't re-enter my plan at the gym.
4. As a user, I want to tick off each set with one tap so logging doesn't interrupt training.
5. As a user, I want to untick a set I ticked by mistake.
6. As a user, I want to end a workout early and still keep what I did.
7. As a user, I want my workout to survive a locked phone, a reload or lost signal.
8. As a user, I want to see past workouts so I can match or beat last time.

### Functional requirements

| ID | Requirement | Story |
| --- | --- | --- |
| FR1 | The system lets a user sign up, log in and log out with email and password | 1 |
| FR2 | The system stores a profile per user, including the weight unit (kg or lb) | 1 |
| FR3 | A user can browse a shared exercise catalogue, each exercise typed as weighted, bodyweight or timed and shown with a picture; only the owner can change it | 2 |
| FR4 | A user can create, edit, duplicate and delete workout templates | 2 |
| FR5 | A template holds an ordered list of exercises; each has one or more sets with target reps and an optional target weight | 2 |
| FR6 | Starting a workout copies the template into a new session with status in progress | 3 |
| FR7 | Only one session per user can be in progress at a time; reopening the app resumes it | 3, 7 |
| FR8 | A user can tick and untick any set; ticking records the completion time | 4 |
| FR9 | A user can add or skip a set during the session | 5 |
| FR10 | The session completes automatically when every set is ticked, after a confirmation | 4 |
| FR11 | A user can end a session early; it is saved with status ended early | 6 |
| FR12 | The history page lists sessions newest first, with date, name, duration and sets done | 8 |
| FR13 | A session detail page shows every exercise and set with its planned reps and weight, and whether it was done | 8 |
| FR14 | Editing or deleting a template never changes past sessions | 8 |

### Non-functional requirements

| ID | Category | Requirement |
| --- | --- | --- |
| NFR1 | Usability | Designed mobile-first for 360–430 px widths; tap targets at least 44 × 44 px; usable one-handed |
| NFR2 | Usability | Laptop layout usable at 1280 px and wider |
| NFR3 | Reliability | Set ticks are saved locally at once and synced when online; no data loss on reload, lock or offline |
| NFR4 | Security | Row Level Security on every table; users can access only their own rows |
| NFR5 | Security | No secret keys in the client; only the Supabase anon key is public |
| NFR6 | Performance | Lighthouse performance score of 90+ on mobile; ticking a set updates the screen instantly (optimistic UI) |
| NFR7 | Installability | Passes PWA install criteria: manifest, service worker, icons |
| NFR8 | Accessibility | Semantic HTML, keyboard reachable, WCAG AA colour contrast |
| NFR9 | Maintainability | TypeScript strict mode; database schema versioned as migrations; lint and tests run in CI |

## System architecture

The app is a client-rendered PWA that talks directly to Supabase; there is no custom backend server in the MVP. Row Level Security in Postgres is the authorisation layer, and a local store on the device keeps the live workout safe while offline.

```mermaid
flowchart LR
  subgraph Device["Phone or laptop browser (PWA)"]
    UI[React UI] -->|every tick saved here first| LS[(Local store\nZustand + IndexedDB)]
    LS -->|synced when back online| Q[TanStack Query]
    SW[Service worker\napp shell offline]
  end
  subgraph Supabase["Supabase (cloud)"]
    Auth -->|JWT| API[REST API / PostgREST]
    API -->|queries as the user| PG[(Postgres + RLS)]
  end
  Q -->|HTTPS| API
  Vercel -->|serves app files| SW
  GH[GitHub Actions] -->|deploys| Vercel
  GH -->|migrations| PG
```

The UI never waits on the network: ticks land in the local store, which syncs through TanStack Query to Supabase when a connection is available.

### Technology stack

| Layer | Choice | Why |
| --- | --- | --- |
| Language | TypeScript (strict) | Types shared end to end, generated from the database schema |
| UI framework | React with Vite, React Router | Fast dev server, simple static build; no server rendering needed for a logged-in app |
| Styling | Tailwind CSS | Quick mobile-first layouts and consistent spacing |
| Server state | TanStack Query | Caching, optimistic updates and retry for Supabase calls |
| Local state and offline | Zustand with persistence to IndexedDB | Live session survives reloads and lost signal; queued writes sync later |
| PWA | vite-plugin-pwa (Workbox) | Manifest, service worker and offline app shell |
| Backend | Supabase: Postgres, Auth, auto-generated REST API | Relational data, built-in auth, no server to run |
| Authorisation | Postgres Row Level Security | Access rules enforced in the database, not only in the UI |
| Hosting | Vercel (frontend), Supabase cloud (database) | Free tiers, preview deploy per pull request |
| Testing | Vitest, React Testing Library, Playwright | Unit, component and end-to-end coverage |
| CI | GitHub Actions | Lint, type-check and tests on every push |

### Key design decisions

Each decision will also be kept as a short Architecture Decision Record (ADR) in the repo under `docs/adr/`.

1. **No custom backend.** Supabase's API plus RLS covers every MVP need. A server function is added only if logic must not run on the client.
2. **Templates and sessions are separate.** A session stores a copy of the plan when it starts, so history stays accurate after templates change.
3. **Local-first live workout.** Ticks write to the local store first and sync to Supabase in the background. The screen never waits on the network.
4. **Security in the database.** Every table has RLS policies keyed on `auth.uid()`, so a bug in the UI cannot expose another user's data.
5. **Vite over Next.js.** Every page sits behind login, so server rendering and SEO add complexity without benefit.

## Data model

The schema has seven tables in two groups: a plan side (exercises, templates and their sets) and a history side (sessions and their sets). Session sets copy the exercise name and targets when a workout starts, so history stays unchanged when a template is edited or deleted.

ERD: [`docs/diagrams/workedup-erd.drawio`](diagrams/workedup-erd.drawio) (open with diagrams.net).

Every user-owned table traces back to `profiles`; `session_sets` keeps its own copy of names and targets, so deleting a template leaves history intact.

### Tables

| Table | Key columns | Notes |
| --- | --- | --- |
| `profiles` | `id` (PK, FK → `auth.users`), `display_name`, `weight_unit` (`kg` \| `lb`), `created_at` | One row per account, created by a trigger on sign-up |
| `exercises` | `id`, `name`, `type` (`weighted` \| `bodyweight` \| `timed`), `image_path`, `image_credit`, `created_at` | Shared by all users; name unique ignoring case; picture file in the `exercise-images` Storage bucket |
| `workout_templates` | `id`, `user_id`, `name`, `notes`, `created_at`, `updated_at` | A saved routine |
| `template_exercises` | `id`, `template_id`, `exercise_id`, `position` | Ordered exercises in a template; cascade delete with the template |
| `template_sets` | `id`, `template_exercise_id`, `set_number`, `target_reps`, `target_weight` (nullable), `target_seconds` (nullable) | Planned sets |
| `workout_sessions` | `id`, `user_id`, `template_id` (nullable, set null on delete), `name_snapshot`, `status` (`in_progress` \| `completed` \| `ended_early`), `started_at`, `ended_at` | One performed workout |
| `session_sets` | `id`, `session_id`, `exercise_id` (nullable), `exercise_name_snapshot`, `exercise_position`, `set_number`, `target_reps`, `target_weight`, `completed_at` (nullable) | A set is done when `completed_at` is set |

All ids are UUIDs, so the client can create rows offline without clashing. Weights are stored as `numeric(6,2)` in kilograms and converted on screen for users who choose lb.

### Integrity rules

- A partial unique index allows at most one `in_progress` session per user (FR7).
- `ended_at` must be set whenever `status` is not `in_progress`, enforced by a check constraint.
- Starting a workout runs in one database function, `start_session(template_id)`, which copies the template into the session in a single transaction.

### Row Level Security

RLS is enabled on every table. Tables with a `user_id` column use the policy `user_id = auth.uid()` for select, insert, update and delete. Child tables (`template_exercises`, `template_sets`, `session_sets`) check ownership through their parent row. `exercises` is the exception: every logged-in user can read it and nobody can write to it through the API. Policies are tested with two user accounts, checking that user B gets no rows back from user A's data.

## User interface

The MVP has six main screens plus a Profile screen, designed at phone width first and then widened for laptop. Navigation is a bottom tab bar on phones (Workouts, History, Profile) and a left sidebar on laptops. Wireframes will be drawn in Figma during Week 1, as low-fidelity greyscale frames before any visual styling.

### Screen inventory

| Screen | Purpose | Main elements |
| --- | --- | --- |
| Login / sign-up | Access the account | Email and password fields, switch between log in and sign up |
| Workouts (home) | Pick or manage templates | Banner to resume an in-progress session; template cards with name, exercise count and Start button; New template button |
| Template editor | Build a routine | Name field; exercise list with drag to reorder; per exercise, rows of sets (reps, weight); add exercise from library or create new |
| Active workout | Log the session live | Timer since start; one card per exercise; each set a row with its reps, weight and a large tick button; Add set; End workout button |
| History | Review past sessions | Sessions newest first: date, name, duration, sets done, status badge |
| Session detail | See one past session | Every exercise and set, done or skipped; start and end time |

A Profile screen holds the display name, kg/lb setting and log out.

### Active workout design rules

This is the screen used with sweaty hands between sets, so it gets the most care.

- The tick button is at least 48 px and sits on the right, within thumb reach.
- Logging a set is one tap; there are no numbers to type mid-workout.
- A ticked set dims and shows a check; tapping again unticks it.
- The next unticked set is highlighted, and the screen scrolls to it.
- Ending early asks for confirmation and shows how many sets are done.
- An offline indicator appears when sync is pending, without blocking input.

## Development workflow

The project follows a standard team workflow even with one developer: issues, branches, pull requests, automated checks and preview deploys. The history this leaves is part of what the portfolio shows.

### Repository and environments

| Environment | Frontend | Database | Purpose |
| --- | --- | --- | --- |
| Local | Vite dev server | Supabase CLI local stack (Docker) | Daily development and tests (seeded test data) |
| Preview | Vercel preview per pull request | Supabase prod project | Test on a real phone before merging |
| Production | Vercel, `main` branch | Supabase prod project | The live app used at the gym |

The repo is a single GitHub repository:

```
workout-tracker/
├─ src/              React app (features/, components/, lib/)
├─ supabase/
│  ├─ migrations/    versioned SQL: tables, RLS, functions
│  └─ seed.sql       demo exercises and templates
├─ tests/e2e/        Playwright tests
├─ docs/
│  ├─ adr/           architecture decision records
│  └─ diagrams/      ERD and architecture images
└─ .github/workflows/ CI
```

### Process

1. **Plan:** each requirement becomes a GitHub Issue tagged with its FR or NFR id, on a GitHub Projects board (Backlog, In progress, Done).
2. **Branch:** one short-lived branch per issue, named like `feat/fr8-tick-set`.
3. **Commit:** Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`).
4. **Pull request:** CI must pass and the Vercel preview is checked on a phone before merging into `main`.
5. **Database changes:** made only through new migration files; TypeScript types are regenerated after each one.
6. **Release:** merging to `main` deploys the frontend; migrations are pushed to production with the Supabase CLI.

### Testing strategy

| Level | Tool | What it covers |
| --- | --- | --- |
| Unit | Vitest | Template-to-session copy, completion check, unit conversion, sync queue |
| Component | React Testing Library | Set row ticking, template editor behaviour |
| Database | SQL tests against local Supabase | RLS: user B cannot see or change user A's rows |
| End-to-end | Playwright (mobile viewport) | Sign up, create template, start, tick all sets, see it in history |
| Manual | Real phone at the gym | Usability, offline behaviour, speed |

CI runs lint, type-check, unit and component tests on every push, and the end-to-end test on pull requests into `main`.

## Timeline and milestones

The MVP is planned as four weeks of part-time work, with the app in daily gym use by the end of Week 3.

| Week | Theme | Deliverables |
| --- | --- | --- |
| 1 | Foundations | Requirements, ERD and migrations, Figma wireframes, repo + CI + first deploy |
| 2 | Accounts and plans | Auth and profile, exercise library, template editor |
| 3 | Live workout | Start a session, tick sets, finish or end early, history pages |
| 4 | Offline and polish | Offline sync + PWA, unit and E2E tests, README and ADRs |

Gates: **MVP in daily use** after Week 3 (main flow works on a phone); **portfolio-ready** after Week 4 (tests pass, demo live).

Week 1 (highlighted) is the focus of this proposal. Each later week delivers a slice that works end to end, so a slipped week delays the finish without breaking what already works.

### Week 1 deliverables

Week 1 is done when a new account can sign up on a phone at the production URL, its profile row exists, and the RLS test passes in CI.

- [ ] **Requirements:** review this proposal, answer the open questions, and turn every FR and NFR into a GitHub Issue
- [ ] **ERD:** draw the seven-table diagram (dbdiagram.io or Figma) and save it to `docs/diagrams/`
- [ ] **First migration:** all tables, constraints, RLS policies and the `start_session` function, plus `seed.sql`
- [ ] **Wireframes:** low-fidelity Figma frames for all screens at phone width, and the active workout at laptop width
- [ ] **Repo setup:** Vite, React, TypeScript, Tailwind, ESLint and Prettier, with the folder structure above
- [ ] **Supabase setup:** local stack via CLI, one prod project, CLI linked, TypeScript types generated
- [ ] **CI:** GitHub Actions running lint, type-check and tests
- [ ] **First deploy:** Vercel production build with a working sign-up and login screen
- [ ] **ADRs:** records 001–005 for the five design decisions above

## Risks and open questions

The biggest technical risk is offline sync, so it is designed in from Week 1 rather than added at the end.

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Offline sync conflicts or lost writes | Logged sets go missing | Local-first store; UUIDs made on the client; queued writes retried in order; one device per live session |
| Scope creep (charts, timers, social) | MVP never ships | Fixed MVP list; later ideas go to the Backlog column only |
| RLS policy mistakes | Data leaks between users | Policies written in migrations and tested with two accounts in CI |
| iOS Safari PWA limits (storage eviction, install flow) | Offline data cleared or app hard to install | Sync as soon as signal returns; test on an iPhone early; document install steps |
| Supabase free-tier project pause after inactivity | Demo link down when a recruiter visits | Regular personal use keeps it active; note in README |
| Coursework and exams take priority | Timeline slips | Weekly milestones small enough to slip one week without losing the plan |

### Open questions

- [ ] Support timed exercises (planks, cardio) in the MVP, or weighted and bodyweight only?
- [ ] Should a new session pre-fill weights from the last session of the same template instead of the template targets?
- [x] Working name for the app: **WorkedUp**
- [ ] Is a public demo account wanted, and should it reset nightly?
