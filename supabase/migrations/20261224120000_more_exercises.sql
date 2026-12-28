-- =====================================================================
-- More exercises for the shared catalogue: dumbbells, machines and core.
-- Pictures are in supabase/exercise-images (upload: npx supabase seed buckets).
-- =====================================================================
insert into public.exercises (name, type, image_path, image_credit) values
  -- Chest
  ('Dumbbell Bench Press',         'weighted',   'dumbbell-bench-press.webp',         'Everkinetic, CC BY-SA 3.0'),
  ('Dumbbell Fly',                 'weighted',   'dumbbell-fly.webp',                 'cshep442, CC BY-SA 4.0'),
  ('Chest Press Machine',          'weighted',   'chest-press-machine.webp',          'AI-generated for WorkedUp'),
  -- Back
  ('Lat Pulldown',                 'weighted',   'lat-pulldown.webp',                 'AI-generated for WorkedUp'),
  ('Seated Cable Row',             'weighted',   'seated-cable-row.webp',             'Everkinetic, CC BY-SA 3.0'),
  ('One-Arm Dumbbell Row',         'weighted',   'one-arm-dumbbell-row.webp',         'AI-generated for WorkedUp'),
  ('Dumbbell Shrug',               'weighted',   'dumbbell-shrug.webp',               'Everkinetic, CC BY-SA 3.0'),
  -- Shoulders
  ('Dumbbell Shoulder Press',      'weighted',   'dumbbell-shoulder-press.webp',      'Everkinetic, CC BY-SA 3.0'),
  ('Lateral Raise',                'weighted',   'lateral-raise.webp',                'Everkinetic, CC BY-SA 3.0'),
  ('Rear Delt Raise',              'weighted',   'rear-delt-raise.webp',              'cshep442, CC BY-SA 4.0'),
  -- Arms
  ('Dumbbell Curl',                'weighted',   'dumbbell-curl.webp',                'Everkinetic, CC BY-SA 3.0'),
  ('Hammer Curl',                  'weighted',   'hammer-curl.webp',                  'Everkinetic, CC BY-SA 3.0'),
  ('Overhead Tricep Extension',    'weighted',   'overhead-tricep-extension.webp',    'AI-generated for WorkedUp'),
  -- Legs
  ('Dumbbell Squat',               'weighted',   'dumbbell-squat.webp',               'AI-generated for WorkedUp'),
  ('Goblet Squat',                 'weighted',   'goblet-squat.webp',                 'AI-generated for WorkedUp'),
  ('Bulgarian Split Squat',        'weighted',   'bulgarian-split-squat.webp',        'AI-generated for WorkedUp'),
  ('Dumbbell Romanian Deadlift',   'weighted',   'dumbbell-romanian-deadlift.webp',   'AI-generated for WorkedUp'),
  ('Dumbbell Calf Raise',          'weighted',   'dumbbell-calf-raise.webp',          'AI-generated for WorkedUp'),
  ('Leg Extension',                'weighted',   'leg-extension.webp',                'AI-generated for WorkedUp'),
  ('Leg Curl',                     'weighted',   'leg-curl.webp',                     'Everkinetic, CC BY-SA 3.0'),
  -- Core
  ('Crunch',                       'bodyweight', 'crunch.webp',                       'Everkinetic, CC BY-SA 3.0'),
  ('Leg Raise',                    'bodyweight', 'leg-raise.webp',                    'Everkinetic, CC BY-SA 3.0')
-- Skip any that were already added by hand in the dashboard.
on conflict (lower(name)) do nothing;
