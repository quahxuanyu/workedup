import { createClient } from '@supabase/supabase-js'
import type { Database } from './database.types'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!url || !key) {
  throw new Error('Missing Supabase env vars. Copy .env.example to .env.local and fill it in.')
}

// One shared client for the whole app. The <Database> type gives autocomplete for every table.
export const supabase = createClient<Database>(url, key)