import { use } from 'react'
import { SessionContext } from './sessionContext'

/**
 * The current session, kept in sync with Supabase by SessionProvider.
 * undefined = still checking storage, null = signed out.
 */
export function useSession() {
  return use(SessionContext)
}
