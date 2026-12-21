import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Tables, TablesUpdate } from '../../lib/database.types'
import { supabase } from '../../lib/supabase'
import { useUserId } from '../auth/useUserId'

export type Profile = Pick<Tables<'profiles'>, 'display_name' | 'weight_unit'>

// The cache key for one user's profile. Including the user id means two accounts
// used on one device can never share a cache entry.
const profileKey = (userId: string) => ['profile', userId] as const

export function useProfile() {
  const userId = useUserId()

  return useQuery({
    queryKey: profileKey(userId),
    queryFn: async (): Promise<Profile> => {
      const { data, error } = await supabase
        .from('profiles')
        .select('display_name, weight_unit')
        .eq('id', userId)
        .single()
      if (error) throw error // useQuery needs a thrown error to enter its error state
      return data
    },
  })
}

export function useUpdateProfile() {
  const userId = useUserId()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (changes: TablesUpdate<'profiles'>): Promise<Profile> => {
      const { data, error } = await supabase
        .from('profiles')
        .update(changes)
        .eq('id', userId)
        // Return the row as saved, so the cache gets the database's version.
        .select('display_name, weight_unit')
        .single()
      if (error) throw error
      return data
    },
    // Put the saved row straight into the cache. Every component using useProfile
    // re-renders with it, and no second request is needed to refetch it.
    onSuccess: (saved) => queryClient.setQueryData(profileKey(userId), saved),
  })
}
