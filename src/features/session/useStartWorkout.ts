import { useIsMutating, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { RequestError } from '../../lib/requestError'
import { supabase } from '../../lib/supabase'
import { useUserId } from '../auth/useUserId'
import { sessionKeys } from './useActiveWorkout'

const startKey = ['session-start'] as const

/** Start a workout from a template, then open it. */
export function useStartWorkout() {
  const userId = useUserId()
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  return useMutation({
    mutationKey: startKey,
    // Fail straight away when offline. The default would queue it, and the workout
    // would start by itself whenever the phone reconnects.
    networkMode: 'always',
    mutationFn: async (templateId: string) => {
      const { error, status } = await supabase.rpc('start_session', { p_template_id: templateId })
      // 23505: the one-in-progress index refused a second workout, so one is already
      // running (perhaps started on another device). Open that one.
      if (error?.code === '23505') return { alreadyRunning: true }
      if (error) throw new RequestError(error, status)
      return { alreadyRunning: false }
    },
    onSuccess: async ({ alreadyRunning }) => {
      await queryClient.invalidateQueries({ queryKey: sessionKeys.active(userId) })
      await navigate('/workout', { state: { alreadyRunning } })
    },
  })
}

export function useIsStarting() {
  return useIsMutating({ mutationKey: startKey }) > 0
}
