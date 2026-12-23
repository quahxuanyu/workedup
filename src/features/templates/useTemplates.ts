import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import { useUserId } from '../auth/useUserId'
import type { ExerciseType } from '../exercises/exerciseTypes'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type TemplateSummary = { id: string; name: string; exerciseCount: number; setCount: number }

export type TemplateSet = {
  target_reps: number | null
  target_weight: number | null
  target_seconds: number | null
}

export type Template = {
  id: string
  name: string
  notes: string | null
  exercises: { exerciseId: string; name: string; type: ExerciseType; sets: TemplateSet[] }[]
}

/** The JSON save_template() expects. Array order becomes position / set_number. */
export type SaveTemplatePayload = {
  id: string
  name: string
  notes: string | null
  exercises: { exercise_id: string; sets: TemplateSet[] }[]
}

// ---------------------------------------------------------------------------
// Cache keys. The list and each template are cached separately, so opening the
// editor for one template doesn't need the whole list, and vice versa.
// ---------------------------------------------------------------------------

export const templateKeys = {
  all: (userId: string) => ['templates', userId] as const,
  list: (userId: string) => ['templates', userId, 'list'] as const,
  detail: (userId: string, id: string) => ['templates', userId, 'detail', id] as const,
}

// ---------------------------------------------------------------------------
// Queries
// ---------------------------------------------------------------------------

export function useTemplates() {
  const userId = useUserId()
  return useQuery({
    queryKey: templateKeys.list(userId),
    queryFn: async (): Promise<TemplateSummary[]> => {
      // Embedded select: PostgREST joins template_exercises and counts their sets
      // in the same request, so the list needs only one round trip.
      const { data, error } = await supabase
        .from('workout_templates')
        .select('id, name, template_exercises(template_sets(count))')
        .order('name')
      if (error) throw error
      return data.map((t) => ({
        id: t.id,
        name: t.name,
        exerciseCount: t.template_exercises.length,
        setCount: t.template_exercises.reduce((sum, te) => sum + (te.template_sets[0]?.count ?? 0), 0),
      }))
    },
  })
}

async function fetchTemplate(id: string): Promise<Template | null> {
  const { data, error } = await supabase
    .from('workout_templates')
    .select(
      `id, name, notes,
       template_exercises(position, exercise_id, exercises(name, type),
         template_sets(set_number, target_reps, target_weight, target_seconds))`,
    )
    .eq('id', id)
    .maybeSingle() // null rather than an error when it doesn't exist (or isn't yours)
  if (error) throw error
  if (!data) return null

  return {
    id: data.id,
    name: data.name,
    notes: data.notes,
    exercises: [...data.template_exercises]
      .sort((a, b) => a.position - b.position)
      .map((te) => ({
        exerciseId: te.exercise_id,
        name: te.exercises?.name ?? 'Unknown exercise',
        type: te.exercises?.type ?? 'weighted',
        sets: [...te.template_sets]
          .sort((a, b) => a.set_number - b.set_number)
          .map(({ target_reps, target_weight, target_seconds }) => ({
            target_reps,
            target_weight,
            target_seconds,
          })),
      })),
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function useTemplate(id: string) {
  const userId = useUserId()
  return useQuery({
    queryKey: templateKeys.detail(userId, id),
    // A malformed id in the URL can't match any template, and Postgres would reject it
    // with an error. Treat it as "not found" without asking the server.
    queryFn: () => (UUID.test(id) ? fetchTemplate(id) : null),
  })
}

// ---------------------------------------------------------------------------
// Mutations. After each one, invalidate everything under ['templates', userId]:
// the list's counts and any open template both refetch.
// ---------------------------------------------------------------------------

function useInvalidateTemplates() {
  const userId = useUserId()
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: templateKeys.all(userId) })
}

async function saveTemplate(payload: SaveTemplatePayload) {
  const { error } = await supabase.rpc('save_template', { p_template: payload })
  if (error) throw error
}

export function useSaveTemplate() {
  const onSuccess = useInvalidateTemplates()
  return useMutation({ mutationFn: saveTemplate, onSuccess })
}

export function useDeleteTemplate() {
  const onSuccess = useInvalidateTemplates()
  return useMutation({
    mutationFn: async (id: string) => {
      // Cascades to its exercises and sets. Past sessions keep their copy (template_id set null).
      const { error } = await supabase.from('workout_templates').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess,
  })
}

export function useDuplicateTemplate() {
  const onSuccess = useInvalidateTemplates()
  return useMutation({
    // Load the full template, then save a copy under a new id with the same function.
    mutationFn: async ({ id, newId }: { id: string; newId: string }) => {
      const original = await fetchTemplate(id)
      if (!original) throw new Error('Template not found')
      await saveTemplate({
        id: newId,
        name: `${original.name} (copy)`.slice(0, 100),
        notes: original.notes,
        exercises: original.exercises.map((e) => ({ exercise_id: e.exerciseId, sets: e.sets })),
      })
    },
    onSuccess,
  })
}
