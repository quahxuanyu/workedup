/**
 * Shown while a mutation is paused: TanStack Query holds writes made offline
 * and sends them once the connection is back.
 */
export function OfflineNote({ show }: { show: boolean }) {
  if (!show) return null
  return (
    <p role="status" className="text-sm font-medium text-amber-300">
      You're offline. This will save when you're back online.
    </p>
  )
}
