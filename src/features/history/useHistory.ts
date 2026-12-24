import { useQuery } from '@tanstack/react-query'
import type { Enums } from '../../lib/database.types'
import { RequestError } from '../../lib/requestError'
import { supabase } from '../../lib/supabase'
import { isUuid } from '../../lib/uuid'
import { useUserId } from '../auth/useUserId'
import { sessionKeys } from '../session/useActiveWorkout'
import { sortSets, type WorkoutSet } from '../session/workout'

// Everything here comes from the session's own rows (name_snapshot, exercise_name_snapshot,
// target_*). Never join templates or exercises: those change, and history must not.

export type FinishedStatus = Exclude<Enums<'session_status'>, 'in_progress'>

type FinishedSession = {
  id: string
  name: string
  status: FinishedStatus
  startedAt: string
  endedAt: string
}
export type SessionSummary = FinishedSession & { setCount: number; doneCount: number }
export type SessionDetail = FinishedSession & { sets: WorkoutSet[] }

/** The columns are nullable / wider in the types, but a finished session always has both. */
function toFinished(row: {
  id: string
  name_snapshot: string
  status: Enums<'session_status'>
  started_at: string
  ended_at: string | null
}): FinishedSession {
  return {
    id: row.id,
    name: row.name_snapshot,
    status: row.status === 'completed' ? 'completed' : 'ended_early',
    startedAt: row.started_at,
    endedAt: row.ended_at ?? row.started_at,
  }
}

export function useHistory() {
  const userId = useUserId()
  return useQuery({
    queryKey: sessionKeys.history(userId),
    queryFn: async (): Promise<SessionSummary[]> => {
      // session_sets is counted twice: every set, and (as "done") only the ticked ones.
      // The database does the counting, so the list never downloads the sets themselves.
      const { data, error, status } = await supabase
        .from('workout_sessions')
        .select(
          'id, name_snapshot, status, started_at, ended_at, session_sets(count), done:session_sets(count)',
        )
        .neq('status', 'in_progress')
        .not('done.completed_at', 'is', null)
        .order('started_at', { ascending: false })
      if (error) throw new RequestError(error, status)
      return data.map((s) => ({
        ...toFinished(s),
        setCount: s.session_sets[0]?.count ?? 0,
        doneCount: s.done[0]?.count ?? 0,
      }))
    },
  })
}

/** One finished session with all its sets, or null if it doesn't exist (or isn't yours). */
export function useHistoryDetail(id: string) {
  const userId = useUserId()
  return useQuery({
    queryKey: sessionKeys.historyDetail(userId, id),
    queryFn: async (): Promise<SessionDetail | null> => {
      if (!isUuid(id)) return null
      const { data, error, status } = await supabase
        .from('workout_sessions')
        .select(
          `id, name_snapshot, status, started_at, ended_at,
           session_sets(id, exercise_id, exercise_name_snapshot, exercise_position, set_number,
             target_reps, target_weight, target_seconds, completed_at)`,
        )
        .eq('id', id)
        .neq('status', 'in_progress')
        .maybeSingle()
      if (error) throw new RequestError(error, status)
      return data && { ...toFinished(data), sets: sortSets(data.session_sets) }
    },
  })
}
