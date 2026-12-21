import type { Session } from '@supabase/supabase-js'
import { createContext } from 'react'

/** undefined = still checking storage, null = signed out. */
export const SessionContext = createContext<Session | null | undefined>(undefined)
