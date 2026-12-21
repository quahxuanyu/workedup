-- =====================================================================
-- Local development seed. Runs after the migrations on `npx supabase db reset`.
-- LOCAL ONLY: `db push` never runs this file, so none of it reaches production.
--
-- Log in with:  test@workedup.dev / password123
-- =====================================================================

-- ---------------------------------------------------------------------
-- Test user
-- Supabase Auth keeps accounts in auth.users (the account and its password
-- hash) and auth.identities (how the account logs in: here, by email).
-- Sign-up normally writes both; we insert them the same way it would.
-- ---------------------------------------------------------------------
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at,
  -- Auth reads these as text and fails on NULL, so they must be empty strings.
  confirmation_token, recovery_token, email_change, email_change_token_new,
  email_change_token_current, phone_change, phone_change_token, reauthentication_token
) values (
  '00000000-0000-0000-0000-000000000000',
  '00000000-0000-4000-8000-000000000001',
  'authenticated',
  'authenticated',
  'test@workedup.dev',
  -- bcrypt hash, the same format Auth stores; it checks logins against this.
  extensions.crypt('password123', extensions.gen_salt('bf')),
  now(),  -- already confirmed, so no email link is needed
  '{"provider": "email", "providers": ["email"]}',
  '{"display_name": "Test User"}',  -- handle_new_user() copies this into profiles
  now(), now(),
  '', '', '', '', '', '', '', ''
);

insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
values (
  '00000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000001',
  '{"sub": "00000000-0000-4000-8000-000000000001", "email": "test@workedup.dev", "email_verified": true}',
  'email',
  now(), now()
);

-- The on_auth_user_created trigger has now created the matching profiles row.

-- ---------------------------------------------------------------------
-- Exercise library
-- The seed runs as an admin with no logged-in user, so auth.uid() is null and
-- user_id has to be given explicitly.
-- ---------------------------------------------------------------------
insert into public.exercises (user_id, name, type)
select '00000000-0000-4000-8000-000000000001', name, type::public.exercise_type
from (values
  ('Bench Press',          'weighted'),
  ('Overhead Press',       'weighted'),
  ('Incline Dumbbell Press', 'weighted'),
  ('Tricep Dips',          'bodyweight'),
  ('Push-up',              'bodyweight'),
  ('Back Squat',           'weighted'),
  ('Romanian Deadlift',    'weighted'),
  ('Walking Lunge',        'bodyweight'),
  ('Plank',                'timed')
) as e(name, type);

-- ---------------------------------------------------------------------
-- Templates
-- ---------------------------------------------------------------------
insert into public.workout_templates (id, user_id, name, notes) values
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-000000000001',
   'Push day', 'Chest, shoulders, triceps'),
  ('00000000-0000-4000-8000-0000000000a2', '00000000-0000-4000-8000-000000000001',
   'Leg day', 'Squat focus');

-- One row per exercise in a template: its position, and the sets to create.
-- Exercises are looked up by name, which is unique per user.
create temporary table seed_plan (
  template_id uuid, position int, exercise text,
  sets int, reps int, weight numeric, seconds int
) on commit drop;

insert into seed_plan values
  -- Push day
  ('00000000-0000-4000-8000-0000000000a1', 0, 'Bench Press',            4, 8,    60,   null),
  ('00000000-0000-4000-8000-0000000000a1', 1, 'Overhead Press',         3, 8,    40,   null),
  ('00000000-0000-4000-8000-0000000000a1', 2, 'Incline Dumbbell Press', 3, 10,   22.5, null),
  ('00000000-0000-4000-8000-0000000000a1', 3, 'Tricep Dips',            3, 12,   null, null),
  ('00000000-0000-4000-8000-0000000000a1', 4, 'Push-up',                2, 15,   null, null),
  -- Leg day
  ('00000000-0000-4000-8000-0000000000a2', 0, 'Back Squat',             5, 5,    80,   null),
  ('00000000-0000-4000-8000-0000000000a2', 1, 'Romanian Deadlift',      3, 10,   60,   null),
  ('00000000-0000-4000-8000-0000000000a2', 2, 'Walking Lunge',          3, 12,   null, null),
  ('00000000-0000-4000-8000-0000000000a2', 3, 'Plank',                  3, null, null, 45);

insert into public.template_exercises (template_id, exercise_id, position)
select p.template_id, e.id, p.position
from seed_plan p
join public.exercises e
  on e.name = p.exercise and e.user_id = '00000000-0000-4000-8000-000000000001';

-- generate_series makes set_number 1..sets for each exercise, all with the same targets.
insert into public.template_sets (template_exercise_id, set_number, target_reps, target_weight, target_seconds)
select te.id, n, p.reps, p.weight, p.seconds
from seed_plan p
join public.template_exercises te
  on te.template_id = p.template_id and te.position = p.position
cross join generate_series(1, p.sets) as n;
