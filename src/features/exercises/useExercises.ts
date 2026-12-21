import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Tables } from '../../lib/database.types'
import { supabase } from '../../lib/supabase'
import { useUserId } from '../auth/useUserId'
import type { ExerciseType } from './exerciseTypes'

export type Exercise = Pick<Tables<'exercises'>, 'id' | 'name' | 'type'>

export const exercisesKey = (userId: string) => ['exercises', userId] as const

/** Thrown when deleting an exercise that templates still use (the FK is "on delete restrict"). */
export class ExerciseInUseError extends Error {
  templateNames: string[]

  constructor(templateNames: string[]) {
    super('Exercise is used in a template')
    this.templateNames = templateNames
  }
}

export function useExercises() {
  const userId = useUserId()
  return useQuery({
    queryKey: exercisesKey(userId),
    queryFn: async (): Promise<Exercise[]> => {
      const { data, error } = await supabase
        .from('exercises')
        .select('id, name, type')
        .order('name')
      if (error) throw error
      return data
    },
  })
}

/**
 * After any change, mark the list stale so it refetches. Unlike the profile, there's no
 * single row to drop into the cache: an add or rename also changes the sort order, so
 * reloading the list from the database is simpler and can't get out of step.
 */
function useInvalidateExercises() {
  const userId = useUserId()
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: exercisesKey(userId) })
}

export function useAddExercise() {
  const onSuccess = useInvalidateExercises()
  return useMutation({
    mutationFn: async (exercise: { name: string; type: ExerciseType }) => {
      // user_id isn't sent: the column defaults to auth.uid(), and RLS checks it matches.
      const { error } = await supabase.from('exercises').insert(exercise)
      if (error) throw error
    },
    onSuccess,
  })
}

export function useRenameExercise() {
  const onSuccess = useInvalidateExercises()
  return useMutation({
    mutationFn: async ({ id, name }: { id: string; name: string }) => {
      const { error } = await supabase.from('exercises').update({ name }).eq('id', id)
      if (error) throw error
    },
    onSuccess,
  })
}

export function useDeleteExercise() {
  const onSuccess = useInvalidateExercises()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('exercises').delete().eq('id', id)
      // 23503 = foreign key violation: a template_exercises row still points at it.
      // Look up which templates, so the message can name them.
      if (error?.code === '23503') {
        const { data } = await supabase
          .from('template_exercises')
          .select('workout_templates(name)')
          .eq('exercise_id', id)
        const names = [...new Set((data ?? []).flatMap((r) => r.workout_templates?.name ?? []))]
        throw new ExerciseInUseError(names)
      }
      if (error) throw error
    },
    onSuccess,
  })
}
