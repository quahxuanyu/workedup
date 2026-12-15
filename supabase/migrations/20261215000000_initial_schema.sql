-- =====================================================================
-- Workout Tracker: initial schema
-- Tables, constraints, indexes, Row Level Security, and the
-- start_session() function that copies a template into a session.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Enum types
-- ---------------------------------------------------------------------
create type public.weight_unit    as enum ('kg', 'lb');
create type public.exercise_type  as enum ('weighted', 'bodyweight', 'timed');
create type public.session_status as enum ('in_progress', 'completed', 'ended_early');

-- ---------------------------------------------------------------------
-- profiles: one row per auth user (created by trigger on sign-up)
-- ---------------------------------------------------------------------
create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  display_name  text,
  weight_unit   public.weight_unit not null default 'kg',
  created_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- exercises: the user's exercise library
-- ---------------------------------------------------------------------
create table public.exercises (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 100),
  type        public.exercise_type not null default 'weighted',
  created_at  timestamptz not null default now(),
  unique (user_id, name)
);

-- ---------------------------------------------------------------------
-- Plan side: templates -> template_exercises -> template_sets
-- ---------------------------------------------------------------------
create table public.workout_templates (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 100),
  notes       text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.template_exercises (
  id           uuid primary key default gen_random_uuid(),
  template_id  uuid not null references public.workout_templates (id) on delete cascade,
  -- restrict: an exercise used in a template can't be deleted until it is removed from the template
  exercise_id  uuid not null references public.exercises (id) on delete restrict,
  position     integer not null check (position >= 0),
  unique (template_id, position) deferrable initially deferred  -- deferred so reordering in one transaction works
);

create table public.template_sets (
  id                    uuid primary key default gen_random_uuid(),
  template_exercise_id  uuid not null references public.template_exercises (id) on delete cascade,
  set_number            integer not null check (set_number >= 1),
  target_reps           integer check (target_reps > 0),
  target_weight         numeric(6,2) check (target_weight >= 0),
  target_seconds        integer check (target_seconds > 0),          -- for timed exercises
  unique (template_exercise_id, set_number) deferrable initially deferred
);

-- ---------------------------------------------------------------------
-- History side: sessions -> session_sets
-- ---------------------------------------------------------------------
create table public.workout_sessions (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  template_id    uuid references public.workout_templates (id) on delete set null,
  name_snapshot  text not null,
  status         public.session_status not null default 'in_progress',
  started_at     timestamptz not null default now(),
  ended_at       timestamptz,
  -- a finished session must have an end time; a live one must not
  constraint ended_at_matches_status check (
    (status = 'in_progress' and ended_at is null) or
    (status <> 'in_progress' and ended_at is not null and ended_at >= started_at)
  )
);

-- at most one in-progress session per user (FR7)
create unique index one_in_progress_session_per_user
  on public.workout_sessions (user_id)
  where status = 'in_progress';

create table public.session_sets (
  id                      uuid primary key default gen_random_uuid(),
  session_id              uuid not null references public.workout_sessions (id) on delete cascade,
  exercise_id             uuid references public.exercises (id) on delete set null,
  exercise_name_snapshot  text not null,
  exercise_position       integer not null check (exercise_position >= 0),
  set_number              integer not null check (set_number >= 1),
  target_reps             integer check (target_reps > 0),
  target_weight           numeric(6,2) check (target_weight >= 0),
  target_seconds          integer check (target_seconds > 0),
  completed_at            timestamptz,                               -- null = not done
  unique (session_id, exercise_position, set_number)
);

-- ---------------------------------------------------------------------
-- Indexes on foreign keys (Postgres does not create these automatically)
-- ---------------------------------------------------------------------
create index on public.exercises          (user_id);
create index on public.workout_templates  (user_id);
create index on public.template_exercises (template_id);
create index on public.template_exercises (exercise_id);
create index on public.template_sets      (template_exercise_id);
create index on public.workout_sessions   (user_id, started_at desc);   -- history list, newest first
create index on public.workout_sessions   (template_id);
create index on public.session_sets       (session_id);
create index on public.session_sets       (exercise_id);

-- ---------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------

-- create a profile automatically when a user signs up
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, new.raw_user_meta_data ->> 'display_name');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- keep workout_templates.updated_at current
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger workout_templates_set_updated_at
  before update on public.workout_templates
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Row Level Security
-- (select auth.uid()) is wrapped in a sub-select so Postgres evaluates it
-- once per query instead of once per row.
-- ---------------------------------------------------------------------
alter table public.profiles           enable row level security;
alter table public.exercises          enable row level security;
alter table public.workout_templates  enable row level security;
alter table public.template_exercises enable row level security;
alter table public.template_sets      enable row level security;
alter table public.workout_sessions   enable row level security;
alter table public.session_sets       enable row level security;

-- profiles: read and update your own row (insert happens via trigger)
create policy "own profile: select" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "own profile: update" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- tables with a user_id column: full access to your own rows
create policy "own exercises" on public.exercises
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "own templates" on public.workout_templates
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "own sessions" on public.workout_sessions
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and (template_id is null or exists (
      select 1 from public.workout_templates t
      where t.id = template_id and t.user_id = (select auth.uid())
    ))
  );

-- child tables: ownership is checked through the parent row
create policy "own template exercises" on public.template_exercises
  for all to authenticated
  using (exists (
    select 1 from public.workout_templates t
    where t.id = template_id and t.user_id = (select auth.uid())
  ))
  with check (
    exists (
      select 1 from public.workout_templates t
      where t.id = template_id and t.user_id = (select auth.uid())
    )
    and exists (  -- can't point at someone else's exercise
      select 1 from public.exercises e
      where e.id = exercise_id and e.user_id = (select auth.uid())
    )
  );

create policy "own template sets" on public.template_sets
  for all to authenticated
  using (exists (
    select 1
    from public.template_exercises te
    join public.workout_templates t on t.id = te.template_id
    where te.id = template_exercise_id and t.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1
    from public.template_exercises te
    join public.workout_templates t on t.id = te.template_id
    where te.id = template_exercise_id and t.user_id = (select auth.uid())
  ));

create policy "own session sets" on public.session_sets
  for all to authenticated
  using (exists (
    select 1 from public.workout_sessions s
    where s.id = session_id and s.user_id = (select auth.uid())
  ))
  with check (
    exists (
      select 1 from public.workout_sessions s
      where s.id = session_id and s.user_id = (select auth.uid())
    )
    and (exercise_id is null or exists (
      select 1 from public.exercises e
      where e.id = exercise_id and e.user_id = (select auth.uid())
    ))
  );

-- ---------------------------------------------------------------------
-- start_session(template_id): copy a template into a new session in
-- one transaction. Runs as the calling user (security invoker), so RLS
-- still applies: you can only start from your own template.
-- Call from the client: supabase.rpc('start_session', { p_template_id })
-- ---------------------------------------------------------------------
create function public.start_session(p_template_id uuid)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_session_id uuid;
  v_name       text;
begin
  select t.name into v_name
  from public.workout_templates t
  where t.id = p_template_id;

  if v_name is null then
    raise exception 'Template not found' using errcode = 'P0002';
  end if;

  -- fails with a unique violation if a session is already in progress
  insert into public.workout_sessions (user_id, template_id, name_snapshot)
  values (auth.uid(), p_template_id, v_name)
  returning id into v_session_id;

  insert into public.session_sets (
    session_id, exercise_id, exercise_name_snapshot, exercise_position,
    set_number, target_reps, target_weight, target_seconds
  )
  select
    v_session_id, e.id, e.name, te.position,
    ts.set_number, ts.target_reps, ts.target_weight, ts.target_seconds
  from public.template_exercises te
  join public.exercises     e  on e.id = te.exercise_id
  join public.template_sets ts on ts.template_exercise_id = te.id
  where te.template_id = p_template_id;

  return v_session_id;
end;
$$;

revoke execute on function public.start_session(uuid) from public, anon;
grant  execute on function public.start_session(uuid) to authenticated;
