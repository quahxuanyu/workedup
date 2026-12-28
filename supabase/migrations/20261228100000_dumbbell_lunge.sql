-- The lunge is done holding dumbbells, so it needs a weight. Same row and id, so templates
-- keep it (with a blank weight to fill in), and past sessions keep the old name.
update public.exercises
  set name = 'Dumbbell Lunge', type = 'weighted'
  where name = 'Walking Lunge';
