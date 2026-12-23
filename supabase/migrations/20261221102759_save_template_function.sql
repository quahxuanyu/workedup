-- =====================================================================
-- save_template(p_template): save a template, its exercises and their sets
-- in one transaction, so a template is never left half-saved.
--
-- p_template is the whole template as JSON:
--   {
--     "id": "<uuid>",            -- made by the client, so new templates work the same way
--     "name": "Push day",
--     "notes": "optional",
--     "exercises": [             -- in order: array index becomes position (0, 1, 2...)
--       { "exercise_id": "<uuid>",
--         "sets": [               -- in order: array index becomes set_number (1, 2, 3...)
--           { "target_reps": 8, "target_weight": 60, "target_seconds": null } ] } ]
--   }
--
-- Strategy: upsert the template row, delete its exercises (their sets go with
-- them via on delete cascade), then insert the new ones. Positions and set
-- numbers are rebuilt from array order every time, so reordering can never
-- collide with the unique (template_id, position) constraint. Nothing else
-- references template_exercises or template_sets, and history links only to
-- the template row, which is updated, never deleted.
--
-- security invoker: runs as the calling user, so RLS still checks every row
-- (you can only save your own template, using your own exercises).
-- Call from the client: supabase.rpc('save_template', { p_template })
-- =====================================================================
create function public.save_template(p_template jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_template_id uuid := (p_template ->> 'id')::uuid;
  v_template_exercise_id uuid;
  v_exercise jsonb;
  v_position integer;
begin
  if v_template_id is null then
    raise exception 'Template id is required' using errcode = '22023';
  end if;

  -- user_id isn't set here: it defaults to auth.uid() on insert. If the id belongs
  -- to another user's template, RLS rejects the update.
  insert into public.workout_templates (id, name, notes)
  values (v_template_id, p_template ->> 'name', nullif(btrim(p_template ->> 'notes'), ''))
  on conflict (id) do update
    set name = excluded.name, notes = excluded.notes;

  delete from public.template_exercises where template_id = v_template_id;

  for v_exercise, v_position in
    select e, (i - 1)::integer
    from jsonb_array_elements(coalesce(p_template -> 'exercises', '[]'::jsonb)) with ordinality as t(e, i)
  loop
    -- An exercise with no sets would silently vanish when a session is started from
    -- the template, so it isn't allowed.
    if jsonb_array_length(coalesce(v_exercise -> 'sets', '[]'::jsonb)) = 0 then
      raise exception 'Every exercise needs at least one set' using errcode = '22023';
    end if;

    insert into public.template_exercises (template_id, exercise_id, position)
    values (v_template_id, (v_exercise ->> 'exercise_id')::uuid, v_position)
    returning id into v_template_exercise_id;

    insert into public.template_sets
      (template_exercise_id, set_number, target_reps, target_weight, target_seconds)
    select
      v_template_exercise_id,
      n::integer,
      (s ->> 'target_reps')::integer,
      (s ->> 'target_weight')::numeric,
      (s ->> 'target_seconds')::integer
    from jsonb_array_elements(v_exercise -> 'sets') with ordinality as t(s, n);
  end loop;

  return v_template_id;
end;
$$;

revoke execute on function public.save_template(jsonb) from public, anon;
grant  execute on function public.save_template(jsonb) to authenticated;
