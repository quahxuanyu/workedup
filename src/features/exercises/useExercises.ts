import { useQuery } from '@tanstack/react-query'
import type { Tables } from '../../lib/database.types'
import { supabase } from '../../lib/supabase'

export type Exercise = Pick<
  Tables<'exercises'>,
  'id' | 'name' | 'type' | 'image_path' | 'image_credit'
>

/**
 * The exercise catalogue, shared by every user and read-only in the app (RLS has no write
 * policy). New exercises are added in the Supabase dashboard. The key has no user id
 * because the list is the same for everyone.
 */
export function useExercises() {
  return useQuery({
    queryKey: ['exercises'],
    queryFn: async (): Promise<Exercise[]> => {
      const { data, error } = await supabase
        .from('exercises')
        .select('id, name, type, image_path, image_credit')
        .order('name')
      if (error) throw error
      return data
    },
  })
}
