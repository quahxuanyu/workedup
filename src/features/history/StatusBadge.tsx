import type { FinishedStatus } from './useHistory'

export function StatusBadge({ status }: { status: FinishedStatus }) {
  const completed = status === 'completed'
  return (
    <span
      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
        completed ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'
      }`}
    >
      {completed ? 'Completed' : 'Ended early'}
    </span>
  )
}
