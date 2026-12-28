-- =====================================================================
-- FR14: editing or deleting a template never changes past sessions.
-- Run with: npx supabase test db
--
-- Everything happens in one transaction that is rolled back at the end, and
-- the test makes its own user, so it needs no seed data and leaves none behind.
-- =====================================================================
begin;
create extension if not exists pgtap with schema extensions;
select plan(11);

-- ---------------------------------------------------------------------
-- Arrange: a user with two exercises and one template
-- ---------------------------------------------------------------------
insert into auth.users (id, email)
values ('10000000-0000-4000-8000-000000000001', 'history-test@example.com');

-- Exercises are shared and only an admin can add them. Names differ from the catalogue's.
insert into public.exercises (id, name, type) values
  ('10000000-0000-4000-8000-0000000000e1', 'Test Press', 'weighted'),
  ('10000000-0000-4000-8000-0000000000e2', 'Test Hold', 'timed');

-- From here on, act as the user through RLS, exactly as the app does.
set local role authenticated;
set local request.jwt.claims = '{"sub": "10000000-0000-4000-8000-000000000001", "role": "authenticated"}';

select public.save_template('{
  "id": "10000000-0000-4000-8000-0000000000a1", "name": "Push day", "notes": null,
  "exercises": [
    {"exercise_id": "10000000-0000-4000-8000-0000000000e1", "sets": [
      {"target_reps": 8, "target_weight": 60, "target_seconds": null},
      {"target_reps": 6, "target_weight": 62.5, "target_seconds": null}]},
    {"exercise_id": "10000000-0000-4000-8000-0000000000e2", "sets": [
      {"target_reps": null, "target_weight": null, "target_seconds": 45}]}
  ]}');

-- Do the workout: tick the first set, skip the rest, end early.
select public.start_session('10000000-0000-4000-8000-0000000000a1');
update public.session_sets set completed_at = now()
  where exercise_position = 0 and set_number = 1;
update public.workout_sessions set status = 'ended_early', ended_at = now();

-- What History shows, read only from the session's own columns.
create view pg_temp.history as
  select s.name_snapshot, s.status, s.started_at, s.ended_at,
         ss.exercise_position, ss.exercise_name_snapshot, ss.set_number,
         ss.target_reps, ss.target_weight, ss.target_seconds, ss.completed_at
  from public.workout_sessions s
  join public.session_sets ss on ss.session_id = s.id;

create temporary table before_changes as select * from pg_temp.history;

select is((select count(*) from before_changes), 3::bigint, 'the session has all 3 sets');
select is((select count(*) from before_changes where completed_at is not null), 1::bigint, '1 set is done');

-- ---------------------------------------------------------------------
-- Edit the template: new name, new targets, one exercise gone, one set added
-- ---------------------------------------------------------------------
select public.save_template('{
  "id": "10000000-0000-4000-8000-0000000000a1", "name": "Renamed", "notes": null,
  "exercises": [
    {"exercise_id": "10000000-0000-4000-8000-0000000000e1", "sets": [
      {"target_reps": 1, "target_weight": 100, "target_seconds": null},
      {"target_reps": 1, "target_weight": 100, "target_seconds": null},
      {"target_reps": 1, "target_weight": 100, "target_seconds": null}]}
  ]}');

select is((select name from public.workout_templates), 'Renamed', 'the template really was edited');
select set_eq('select * from pg_temp.history', 'select * from before_changes',
  'editing the template leaves the session unchanged');

-- ---------------------------------------------------------------------
-- Rename an exercise (as an admin, the only one who can)
-- ---------------------------------------------------------------------
reset role;
update public.exercises set name = 'Renamed Press' where id = '10000000-0000-4000-8000-0000000000e1';

select is((select name from public.exercises where id = '10000000-0000-4000-8000-0000000000e1'),
  'Renamed Press', 'the exercise really was renamed');
set local role authenticated;
select set_eq('select * from pg_temp.history', 'select * from before_changes',
  'renaming an exercise leaves the session unchanged');

-- ---------------------------------------------------------------------
-- Delete the template, then the exercises
-- ---------------------------------------------------------------------
delete from public.workout_templates;

select is_empty('select 1 from public.workout_templates', 'the template really was deleted');
select set_eq('select * from pg_temp.history', 'select * from before_changes',
  'deleting the template leaves the session unchanged');
select is((select template_id from public.workout_sessions), null,
  'the session just loses its link to the template');

reset role;
delete from public.exercises where id::text like '10000000-%';

select is_empty($$select 1 from public.exercises where id::text like '10000000-%'$$,
  'the exercises really were deleted');
set local role authenticated;
select set_eq('select * from pg_temp.history', 'select * from before_changes',
  'deleting the exercises leaves the session unchanged');

select * from finish();
rollback;
