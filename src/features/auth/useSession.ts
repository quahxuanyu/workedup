import type { Session } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

/**
 * The current session, kept in sync with Supabase.
 * undefined = still checking storage, null = signed out.
 */
export function useSession() {
  const [session, setSession] = useState<Session | null>()

  useEffect(() => {
    // Fires once on subscribe (INITIAL_SESSION, read from localStorage), then on every
    // sign-in, sign-out and token refresh, so no separate getSession() call is needed.
    // Keep this callback synchronous: awaiting other supabase calls in here can deadlock.
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  return session
}
