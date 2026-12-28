-- =====================================================================
-- Exercises are shared and read-only; templates stay private; and a user
-- can be deleted even when their templates use exercises.
-- Run with: npx supabase test db
-- =====================================================================
begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

insert into auth.users (id, email) values
  ('20000000-0000-4000-8000-00000000000a', 'user-a@example.com'),
  ('20000000-0000-4000-8000-00000000000b', 'user-b@example.com');
insert into public.exercises (id, name, type)
values ('20000000-0000-4000-8000-0000000000e1', 'Test Press', 'weighted');

select throws_ok($$insert into public.exercises (name) values ('test press')$$, '23505', null,
  'names are unique, ignoring upper and lower case');

-- ---------------------------------------------------------------------
-- User A: can read and use the exercise, but not change it
-- ---------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub": "20000000-0000-4000-8000-00000000000a", "role": "authenticated"}';

select isnt_empty($$select 1 from public.exercises where name = 'Test Press'$$, 'A can read it');
select throws_ok($$insert into public.exercises (name) values ('Mine')$$, '42501', null, 'A cannot add');
select throws_ok($$update public.exercises set name = 'Hacked'$$, '42501', null, 'A cannot rename');
select throws_ok($$delete from public.exercises$$, '42501', null, 'A cannot delete');
select lives_ok($$select public.save_template('{
  "id": "20000000-0000-4000-8000-0000000000a1", "name": "A plan", "notes": null,
  "exercises": [{"exercise_id": "20000000-0000-4000-8000-0000000000e1",
    "sets": [{"target_reps": 5, "target_weight": 60, "target_seconds": null}]}]}')$$,
  'A can use it in a template');
select lives_ok($$select public.start_session('20000000-0000-4000-8000-0000000000a1')$$,
  'A can start a workout with it');

-- ---------------------------------------------------------------------
-- User B: sees the same exercise, but none of A's templates or workouts
-- ---------------------------------------------------------------------
set local request.jwt.claims = '{"sub": "20000000-0000-4000-8000-00000000000b", "role": "authenticated"}';

select isnt_empty($$select 1 from public.exercises where name = 'Test Press'$$, 'B can read it too');
select is_empty($$select 1 from public.workout_templates union all select 1 from public.template_exercises
  union all select 1 from public.template_sets$$, 'B sees no templates');
select is_empty($$select 1 from public.workout_sessions union all select 1 from public.session_sets$$,
  'B sees no workouts');

-- ---------------------------------------------------------------------
-- Deleting user A removes their data and leaves the exercise
-- ---------------------------------------------------------------------
reset role;
select lives_ok($$delete from auth.users where id = '20000000-0000-4000-8000-00000000000a'$$,
  'a user whose template uses an exercise can be deleted');
select isnt_empty($$select 1 from public.exercises where name = 'Test Press'$$, 'the exercise is still there');

select * from finish();
rollback;
