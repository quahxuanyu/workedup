import {
  onlineManager,
  useIsMutating,
  useMutation,
  useMutationState,
  useQueryClient,
} from '@tanstack/react-query'
import { useSyncExternalStore } from 'react'
import { isTemporary, RequestError } from '../../lib/requestError'
import { supabase } from '../../lib/supabase'
import { useUserId } from '../auth/useUserId'
import { sessionKeys } from './useActiveWorkout'
import { sortSets, type Workout, type WorkoutSet } from './workout'

// On weak signal a request can hang for minutes. Give up after 15 s so it can be retried.
const timeout = () => AbortSignal.timeout(15_000)

/**
 * What every save to the live workout has in common.
 * - scope: saves run one at a time, in the order you tapped, so the last tap wins and
 *   finishing can't overtake a tick.
 * - retry: keep trying while the server can't be reached. If it says no, fail at once.
 */
function saveOptions(userId: string) {
  return {
    mutationKey: sessionKeys.saves(userId),
    scope: { id: `session-save-${userId}` },
    retry: (_failures: number, error: Error) => isTemporary(error),
    retryDelay: (failures: number) => Math.min(1000 * 2 ** failures, 10_000),
  }
}

/** Reads and edits the cached workout, which is what the screen shows. */
function useWorkoutCache() {
  const userId = useUserId()
  const queryClient = useQueryClient()
  const queryKey = sessionKeys.active(userId)

  return {
    userId,
    /** Drop any refetch already under way: its older data would overwrite the optimistic change. */
    cancelRefetch: () => queryClient.cancelQueries({ queryKey }),
    updateSets: (update: (sets: WorkoutSet[]) => WorkoutSet[]) =>
      queryClient.setQueryData<Workout | null>(
        queryKey,
        (workout) => workout && { ...workout, sets: update(workout.sets) },
      ),
    clear: () => queryClient.setQueryData<Workout | null>(queryKey, null),
    /** After the last queued save, check the screen against the database. */
    refetchIfLastSave: () => {
      const pending = queryClient.isMutating({ mutationKey: sessionKeys.saves(userId) })
      // 1 = only the save that is finishing now. Not awaited, so it doesn't hold up the next tap.
      if (pending === 1) void queryClient.invalidateQueries({ queryKey })
    },
  }
}

export type TickInput = {
  setId: string
  completedAt: string | null // null unticks
  previous: string | null // what to go back to if the server refuses
}

/** Tick or untick a set. The screen changes at once and the save follows. */
export function useTickSet(onRejected: (error: Error) => void) {
  const cache = useWorkoutCache()

  return useMutation({
    ...saveOptions(cache.userId),
    mutationFn: async ({ setId, completedAt }: TickInput) => {
      const { error, status } = await supabase
        .from('session_sets')
        .update({ completed_at: completedAt })
        .eq('id', setId)
        // Without select + single, updating a row that's gone would look like a success.
        .select('id')
        .abortSignal(timeout())
        .single()
      if (error) throw new RequestError(error, status)
    },
    onMutate: async ({ setId, completedAt }) => {
      await cache.cancelRefetch()
      cache.updateSets((sets) =>
        sets.map((s) => (s.id === setId ? { ...s, completed_at: completedAt } : s)),
      )
    },
    onError: (error, { setId, completedAt, previous }) => {
      // Undo only this set, and only if it hasn't been tapped again since.
      cache.updateSets((sets) =>
        sets.map((s) =>
          s.id === setId && s.completed_at === completedAt ? { ...s, completed_at: previous } : s,
        ),
      )
      onRejected(error)
    },
    onSettled: cache.refetchIfLastSave,
  })
}

/** Add a set to the live workout. The id is made here, so it can be ticked before it's saved. */
export function useAddSet(onRejected: (error: Error) => void) {
  const cache = useWorkoutCache()

  return useMutation({
    ...saveOptions(cache.userId),
    mutationFn: async ({ sessionId, set }: { sessionId: string; set: WorkoutSet }) => {
      // The first attempt may have been saved even though its reply was lost. Ignoring a
      // duplicate id makes the retry harmless.
      const { error, status } = await supabase
        .from('session_sets')
        .upsert(
          { ...set, completed_at: null, session_id: sessionId },
          { onConflict: 'id', ignoreDuplicates: true },
        )
        .abortSignal(timeout())
      if (error) throw new RequestError(error, status)
    },
    onMutate: async ({ set }) => {
      await cache.cancelRefetch()
      cache.updateSets((sets) => sortSets([...sets, set]))
    },
    onError: (error, { set }) => {
      cache.updateSets((sets) => sets.filter((s) => s.id !== set.id))
      onRejected(error)
    },
    onSettled: cache.refetchIfLastSave,
  })
}

export class UntickedSetsError extends Error {}

export type EndInput = {
  sessionId: string
  startedAt: string
  endedAt: string // when you tapped, not when the save got through
  status: 'completed' | 'ended_early'
}

/** Finish or end the workout. Not optimistic: you leave the screen only once it's saved. */
export function useEndWorkout() {
  const cache = useWorkoutCache()
  const queryClient = useQueryClient()

  return useMutation({
    ...saveOptions(cache.userId),
    mutationKey: [...sessionKeys.saves(cache.userId), 'end'],
    mutationFn: async ({ sessionId, startedAt, endedAt, status }: EndInput) => {
      if (status === 'completed') {
        // Every tick has been sent by now, but one may have been refused, or another
        // device may have added a set. "Completed" has to mean every set is done.
        const unticked = await supabase
          .from('session_sets')
          .select('id')
          .eq('session_id', sessionId)
          .is('completed_at', null)
          .limit(1)
          .abortSignal(timeout())
        if (unticked.error) throw new RequestError(unticked.error, unticked.status)
        if (unticked.data.length > 0) throw new UntickedSetsError()
      }

      // The database refuses an end before the start, which a slow phone clock could cause.
      const safeEnd = new Date(Math.max(Date.parse(endedAt), Date.parse(startedAt))).toISOString()
      const ended = await supabase
        .from('workout_sessions')
        .update({ status, ended_at: safeEnd })
        .eq('id', sessionId)
        .eq('status', 'in_progress') // never overwrite a workout that has already ended
        .select('id')
        .abortSignal(timeout())
      if (ended.error) throw new RequestError(ended.error, ended.status)
      if (ended.data.length > 0) return

      // Nothing updated. Fine if it had already ended (a lost reply, or another device).
      const current = await supabase
        .from('workout_sessions')
        .select('status')
        .eq('id', sessionId)
        .abortSignal(timeout())
        .single()
      if (current.error) throw new RequestError(current.error, current.status)
      if (current.data.status === 'in_progress') throw new Error('Workout was not ended')
    },
    onSuccess: async () => {
      await cache.cancelRefetch()
      cache.clear()
      // The workout that just ended belongs in History now, so its list must reload.
      void queryClient.invalidateQueries({ queryKey: sessionKeys.history(cache.userId) })
    },
    onError: () => void queryClient.invalidateQueries({ queryKey: sessionKeys.active(cache.userId) }),
  })
}

export function useIsEnding() {
  const userId = useUserId()
  return useIsMutating({ mutationKey: [...sessionKeys.saves(userId), 'end'] }) > 0
}

/** Are there unsaved changes, and are they stuck waiting for a connection? */
export function useSaveStatus() {
  const userId = useUserId()
  const online = useSyncExternalStore(
    (onChange) => onlineManager.subscribe(onChange),
    () => onlineManager.isOnline(),
  )
  const failures = useMutationState({
    filters: { mutationKey: sessionKeys.saves(userId), status: 'pending' },
    select: (mutation) => mutation.state.failureCount,
  })
  const unsaved = failures.length > 0
  return { unsaved, waiting: unsaved && (!online || failures.some((n) => n > 0)) }
}
