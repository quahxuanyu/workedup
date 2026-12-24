import { type QueryClient, useQuery, useQueryClient } from '@tanstack/react-query'
import { RequestError } from '../../lib/requestError'
import { supabase } from '../../lib/supabase'
import { useUserId } from '../auth/useUserId'
import { sortSets, type Workout } from './workout'

export const sessionKeys = {
  active: (userId: string) => ['sessions', userId, 'active'] as const,
  history: (userId: string) => ['sessions', userId, 'history'] as const,
  historyDetail: (userId: string, id: string) => ['sessions', userId, 'history', id] as const,
  /** Mutation key shared by every save to the live workout (ticks, added sets, ending). */
  saves: (userId: string) => ['session-save', userId] as const,
}

export function hasPendingSaves(queryClient: QueryClient, userId: string): boolean {
  return queryClient.isMutating({ mutationKey: sessionKeys.saves(userId) }) > 0
}

async function fetchActiveWorkout(): Promise<Workout | null> {
  // RLS limits this to your own sessions, and the database allows only one in progress.
  const { data, error, status } = await supabase
    .from('workout_sessions')
    .select(
      `id, name_snapshot, started_at,
       session_sets(id, exercise_id, exercise_name_snapshot, exercise_position, set_number,
         target_reps, target_weight, target_seconds, completed_at)`,
    )
    .eq('status', 'in_progress')
    .maybeSingle()
  if (error) throw new RequestError(error, status)
  if (!data) return null
  return {
    id: data.id,
    name: data.name_snapshot,
    startedAt: data.started_at,
    sets: sortSets(data.session_sets),
  }
}

/** The workout in progress, or null. Read from the database, so a reload restores it. */
export function useActiveWorkout() {
  const userId = useUserId()
  const queryClient = useQueryClient()
  // While ticks are still being saved, the server is behind the screen. An automatic
  // refetch then would bring back older data and undo them, so hold off until they're saved.
  const whenSaved = () => !hasPendingSaves(queryClient, userId)

  return useQuery({
    queryKey: sessionKeys.active(userId),
    queryFn: fetchActiveWorkout,
    refetchOnMount: whenSaved,
    refetchOnWindowFocus: whenSaved,
    refetchOnReconnect: whenSaved,
  })
}
