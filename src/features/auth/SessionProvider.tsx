import type { Session } from '@supabase/supabase-js'
import { type ReactNode, useEffect, useState } from 'react'
import { queryClient } from '../../lib/queryClient'
import { supabase } from '../../lib/supabase'
import { SessionContext } from './sessionContext'

/** Listens to Supabase once and shares the session with the whole app. */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>()

  useEffect(() => {
    // Fires once on subscribe (INITIAL_SESSION, read from localStorage), then on every
    // sign-in, sign-out and token refresh, so no separate getSession() call is needed.
    // Keep this callback synchronous: awaiting other supabase calls in here can deadlock.
    const { data } = supabase.auth.onAuthStateChange((event, newSession) => {
      // Drop the previous user's cached data, so the next person to log in
      // on this device never sees it.
      if (event === 'SIGNED_OUT') queryClient.clear()
      setSession(newSession)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  return <SessionContext value={session}>{children}</SessionContext>
}
