-- =====================================================================
-- Replace the four barbell exercises with dumbbell versions: point templates
-- at the new exercise, then remove the old one from the catalogue.
-- Past sessions don't change: they keep their own copy of names and targets.
-- =====================================================================
create temporary table swap as
  select old.id as old_id, new.id as new_id
  from (values
    ('Bench Press',       'Dumbbell Bench Press'),
    ('Overhead Press',    'Dumbbell Shoulder Press'),
    ('Back Squat',        'Dumbbell Squat'),
    ('Romanian Deadlift', 'Dumbbell Romanian Deadlift')
  ) as names (old_name, new_name)
  join public.exercises old on old.name = names.old_name
  join public.exercises new on new.name = names.new_name;

-- A barbell weight is wrong for a dumbbell (60 kg total vs 60 kg in each hand), so
-- clear it. Weight is optional, and the owner sets a new one in the editor.
update public.template_sets ts set target_weight = null
  from public.template_exercises te
  join swap on swap.old_id = te.exercise_id
  where ts.template_exercise_id = te.id;

update public.template_exercises te set exercise_id = swap.new_id
  from swap where te.exercise_id = swap.old_id;

delete from public.exercises e using swap where e.id = swap.old_id;

drop table swap;
