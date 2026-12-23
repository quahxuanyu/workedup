import { useEffect } from 'react'
import { useSaveStatus } from './useWorkoutSaves'

/**
 * Unsaved ticks live in memory only, so reloading or closing the page would lose them.
 * Ask the browser to warn first. Used in AppLayout, so it works on every tab.
 */
export function useWarnIfUnsaved() {
  const { unsaved } = useSaveStatus()
  useEffect(() => {
    if (!unsaved) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [unsaved])
}
