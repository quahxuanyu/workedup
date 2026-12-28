-- =====================================================================
-- Exercises become one catalogue shared by every user.
-- Before: each user had their own exercises (user_id, own-rows policies).
-- After:  every logged-in user can read all of them and nobody can change
--         them through the app. New ones are added in the Supabase dashboard
--         (or a migration), which bypasses RLS.
-- Templates and sessions stay private to their owner.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Merge duplicates: keep the oldest exercise of each name (ignoring case)
--    and point everything at it, so existing templates keep working.
-- ---------------------------------------------------------------------
create temporary table exercise_merge as
  select id,
         first_value(id) over (
           partition by lower(btrim(name)) order by created_at, id
         ) as keep_id
  from public.exercises;

update public.template_exercises te set exercise_id = m.keep_id
  from exercise_merge m where te.exercise_id = m.id and m.id <> m.keep_id;
update public.session_sets ss set exercise_id = m.keep_id
  from exercise_merge m where ss.exercise_id = m.id and m.id <> m.keep_id;
delete from public.exercises e
  using exercise_merge m where e.id = m.id and m.id <> m.keep_id;

drop table exercise_merge;

-- ---------------------------------------------------------------------
-- 2. Drop ownership. The first three policies mention exercises.user_id,
--    so they have to go before the column can.
-- ---------------------------------------------------------------------
drop policy "own exercises"          on public.exercises;
drop policy "own template exercises" on public.template_exercises;
drop policy "own session sets"       on public.session_sets;

-- Also drops unique (user_id, name). And since exercises no longer cascade from
-- the user, deleting a user no longer trips over "on delete restrict".
alter table public.exercises drop column user_id;

alter table public.exercises
  add column image_path   text,
  add column image_credit text;

comment on column public.exercises.image_path is
  'File name in the public "exercise-images" Storage bucket, e.g. plank.webp. Null = no picture.';
comment on column public.exercises.image_credit is
  'Who made the picture and its licence, shown on the Picture credits page.';

-- ---------------------------------------------------------------------
-- 3. The starting catalogue. Update the ones that already exist, keeping
--    their ids so templates still point at them, then add the rest.
-- ---------------------------------------------------------------------
create temporary table catalogue (
  name text, type public.exercise_type, image_path text, image_credit text
);

insert into catalogue values
  ('Bench Press',            'weighted',   'bench-press.webp',            'Everkinetic, CC BY-SA 3.0'),
  ('Overhead Press',         'weighted',   'overhead-press.webp',         'Everkinetic, CC BY-SA 3.0'),
  ('Incline Dumbbell Press', 'weighted',   'incline-dumbbell-press.webp', 'Everkinetic, CC BY-SA 3.0'),
  ('Tricep Dips',            'bodyweight', 'tricep-dips.webp',            'cshep442, CC BY-SA 4.0'),
  ('Push-up',                'bodyweight', 'push-up.webp',                'AI-generated for WorkedUp'),
  ('Back Squat',             'weighted',   'back-squat.webp',             'AI-generated for WorkedUp'),
  ('Romanian Deadlift',      'weighted',   'romanian-deadlift.webp',      'AI-generated for WorkedUp'),
  ('Walking Lunge',          'bodyweight', 'walking-lunge.webp',          'Everkinetic, CC BY-SA 3.0'),
  ('Plank',                  'timed',      'plank.webp',                  'AI-generated for WorkedUp');

update public.exercises e
  set name = c.name, type = c.type, image_path = c.image_path, image_credit = c.image_credit
  from catalogue c where lower(btrim(e.name)) = lower(c.name);

insert into public.exercises (name, type, image_path, image_credit)
  select c.name, c.type, c.image_path, c.image_credit
  from catalogue c
  where not exists (select 1 from public.exercises e where e.name = c.name);

-- Leftover personal exercises would now be visible to everyone. Remove those no
-- template uses; one that is in use has to stay, or its template would break.
-- (Past sessions are safe either way: they keep their own copy of the name.)
delete from public.exercises e
  where not exists (select 1 from catalogue c where c.name = e.name)
    and not exists (select 1 from public.template_exercises te where te.exercise_id = e.id);

drop table catalogue;

-- "Plank" and "plank" would be the same exercise twice.
create unique index exercises_name_key on public.exercises (lower(name));

-- ---------------------------------------------------------------------
-- 4. New policies
-- ---------------------------------------------------------------------
-- Read-only: with no insert, update or delete policy, RLS refuses every write. The
-- revoke says so a second time, so one careless policy later can't open it up.
create policy "exercises: read" on public.exercises
  for select to authenticated using (true);
revoke insert, update, delete, truncate on public.exercises from anon, authenticated;

-- As before, minus "the exercise must be yours": the foreign key already makes
-- sure it exists, and everyone may use every exercise.
create policy "own template exercises" on public.template_exercises
  for all to authenticated
  using (exists (
    select 1 from public.workout_templates t
    where t.id = template_id and t.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.workout_templates t
    where t.id = template_id and t.user_id = (select auth.uid())
  ));

create policy "own session sets" on public.session_sets
  for all to authenticated
  using (exists (
    select 1 from public.workout_sessions s
    where s.id = session_id and s.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.workout_sessions s
    where s.id = session_id and s.user_id = (select auth.uid())
  ));

-- ---------------------------------------------------------------------
-- 5. Weights are always stored in kilograms. The app converts to and from
--    lb on screen, so switching units never changes what a weight means.
-- ---------------------------------------------------------------------
comment on column public.template_sets.target_weight is 'Always kilograms; the app converts for lb users.';
comment on column public.session_sets.target_weight  is 'Always kilograms; the app converts for lb users.';
